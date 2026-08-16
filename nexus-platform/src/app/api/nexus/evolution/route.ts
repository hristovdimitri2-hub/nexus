import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import sdk from 'z-ai-web-dev-sdk'
import { emitNexusEvent } from '@/lib/ws-emit'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const mode: string = body.mode || 'analyze'

    if (mode === 'analyze') {
      return handleAnalyze()
    } else if (mode === 'evolve') {
      return handleEvolve()
    } else if (mode === 'reset-prompts') {
      return handleResetPrompts()
    } else {
      return NextResponse.json(
        { error: 'Невалиден режим. Използвайте \'analyze\', \'evolve\' или \'reset-prompts\'.' },
        { status: 400 }
      )
    }
  } catch (error) {
    console.error('Грешка в Evolution Engine:', error)
    return NextResponse.json(
      { error: 'Възникна неочаквана грешка в Evolution Engine' },
      { status: 500 }
    )
  }
}

async function handleAnalyze() {
  // 1. Извличане на всички анализи, групирани по тип
  const allAnalyses = await db.analysis.findMany({
    orderBy: { createdAt: 'desc' },
  })

  // 2. Изчисляване на статистики
  const grouped: Record<string, number[]> = {}
  for (const a of allAnalyses) {
    if (!grouped[a.type]) grouped[a.type] = []
    if (a.quality !== null && a.quality !== undefined) {
      grouped[a.type].push(a.quality)
    }
  }

  const avgQualityByType: Record<string, number> = {}
  for (const [type, qualities] of Object.entries(grouped)) {
    avgQualityByType[type] = qualities.length > 0
      ? qualities.reduce((s, q) => s + q, 0) / qualities.length
      : 0
  }

  const totalAnalyses = allAnalyses.length
  const analysesWithFeedback = allAnalyses.filter(a => a.feedback !== null && a.feedback !== undefined && a.feedback.trim() !== '').length

  // 3. Агенти с техния брой изпълнения
  const agents = await db.agent.findMany({
    select: { id: true, name: true, domain: true, role: true, isActive: true, runCount: true, lastRunAt: true },
    orderBy: { runCount: 'desc' },
  })

  // 4. Последни 5 анализи
  const recentAnalyses = allAnalyses.slice(0, 5).map(a => ({
    id: a.id,
    type: a.type,
    quality: a.quality,
    createdAt: a.createdAt,
    hasFeedback: !!(a.feedback && a.feedback.trim()),
    feedback: a.feedback || null,
  }))

  // 5. История на еволюцията — анализи с тип 'evolution'
  const evolutionHistory = allAnalyses
    .filter(a => a.type === 'evolution')
    .map(a => ({
      id: a.id,
      quality: a.quality,
      createdAt: a.createdAt,
      output: a.output ? a.output.substring(0, 200) : null,
    }))

  return NextResponse.json({
    avgQualityByType,
    totalAnalyses,
    analysesWithFeedback,
    agents,
    recentAnalyses,
    evolutionHistory,
  })
}

async function handleEvolve() {
  // 1. Намиране на анализи с ниско качество
  const lowQualityAnalyses = await db.analysis.findMany({
    where: {
      quality: { lt: 0.8 },
      output: { not: '' },
    },
    orderBy: { createdAt: 'desc' },
    take: 10,
  })

  // 2. Всички агенти
  const agents = await db.agent.findMany({
    where: { isActive: true },
  })

  if (agents.length === 0) {
    return NextResponse.json({
      evolvedAgents: 0,
      improvements: [],
      message: 'Няма активни агенти за еволюция.',
    })
  }

  const llm = sdk.default()
  const improvements: Array<{ agentName: string; changes: string[] }> = []

  for (const agent of agents) {
    try {
      // Подготовка на контекст с нискокачествени анализи
      const lowQualityExamples = lowQualityAnalyses
        .slice(0, 3)
        .map(a => `  - Тип: ${a.type}, Качество: ${a.quality}, Резултат: ${(a.output || '').substring(0, 150)}`)
        .join('\n')

      const systemPrompt = 'Ти си експерт по оптимизация на AI промптове. Анализирай следния агент и предложи подобрен системен промпт. Отговаряй на български.'

      const userPrompt = `Агент: "${agent.name}"
Домейн: ${agent.domain}
Роля: ${agent.role}
Текущ системен промпт:
"""
${agent.systemPrompt}
"""

Примери за анализи с ниско качество (< 0.8):
${lowQualityExamples || 'Няма налични примери.'}

На основата на тази информация, предложи подобрен системен промпт за агента.
Върни ОТГОВОРА САМО като JSON обект, без markdown блокове, без допълнителен текст:
{
  "improvedPrompt": "подобреният системен промпт тук",
  "changes": ["описание на промяна 1", "описание на промяна 2"],
  "reasoning": "обосновка защо тези промени ще подобрят качеството"
}`

      const messages = [
        { role: 'system' as const, content: systemPrompt },
        { role: 'user' as const, content: userPrompt },
      ]

      const result = await llm.chat({ messages, temperature: 0.4 })
      let rawText = result.content.trim()
      rawText = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim()

      let parsed: {
        improvedPrompt?: string
        changes?: string[]
        reasoning?: string
      } = {}

      try {
        parsed = JSON.parse(rawText)
      } catch {
        // Ако парсването е неуспешно, пропусваме този агент
        continue
      }

      if (parsed.improvedPrompt && typeof parsed.improvedPrompt === 'string' && parsed.improvedPrompt.trim().length > 0) {
        // 4. Обновяване на промпта на агента
        await db.agent.update({
          where: { id: agent.id },
          data: { systemPrompt: parsed.improvedPrompt.trim() },
        })

        // 5. Създаване на запис за еволюция
        await db.analysis.create({
          data: {
            type: 'evolution',
            input: JSON.stringify({
              agentId: agent.id,
              agentName: agent.name,
              oldPrompt: agent.systemPrompt,
              lowQualityExamplesCount: lowQualityAnalyses.length,
            }),
            output: JSON.stringify({
              changes: parsed.changes || [],
              reasoning: parsed.reasoning || '',
            }),
            agentId: agent.id,
            quality: 0.9,
          },
        })

        improvements.push({
          agentName: agent.name,
          changes: parsed.changes || [],
        })
      }
    } catch (agentError) {
      console.error(`Грешка при еволюция на агент ${agent.name}:`, agentError)
      // Продължаваме с останалите агенти
    }
  }

  emitNexusEvent('evolution_complete', { evolvedAgents: improvements.length })

  return NextResponse.json({
    evolvedAgents: improvements.length,
    improvements,
    message: improvements.length > 0
      ? `Еволюцията приключи. Обновени са ${improvements.length} агента.`
      : 'Не бяха открити възможности за подобрение на агентите.',
  })
}

async function handleResetPrompts() {
  // Оригинални промптове от seed данните
  const defaultPrompts: Record<string, { name: string; domain: string; role: string; prompt: string }> = {
    researcher_physics: {
      name: 'Нексус-Физик',
      domain: 'Физика',
      role: 'researcher',
      prompt: 'Експерт физик, анализиращ научни публикации и откриващ нови физични феномени.',
    },
    researcher_chemistry: {
      name: 'Нексус-Химик',
      domain: 'Химия',
      role: 'researcher',
      prompt: 'Експерт химик, анализиращ нови материали и химични процеси с фокус върху индустриална приложимост.',
    },
    innovator_engineering: {
      name: 'Нексус-Инженер',
      domain: 'Инженерство',
      role: 'innovator',
      prompt: 'Инновативен инженер, преобразуващ научни открития в практични инженерни решения.',
    },
    analyst_math: {
      name: 'Нексус-Математик',
      domain: 'Математика',
      role: 'analyst',
      prompt: 'Математик, специализиран в оптимизационни алгоритми и количествен анализ.',
    },
    researcher_medicine: {
      name: 'Нексус-Медик',
      domain: 'Медицина',
      role: 'researcher',
      prompt: 'Медицински изследовател, следящ клинични изпитвания и откриващ нови терапевтични възможности.',
    },
    strategist_business: {
      name: 'Нексус-Стратег',
      domain: 'Бизнес',
      role: 'strategist',
      prompt: 'Бизнес стратег, оценяващ пазарен потенциал, рискове и възвръщаемост.',
    },
  }

  // Генерични промптове по роля
  const genericPrompts: Record<string, string> = {
    researcher: 'Изследователски агент, анализиращ научни данни и търсещ нови знания.',
    analyst: 'Аналитичен агент, обработващ данни и генериращ количествени оценки.',
    innovator: 'Иновативен агент, откриващ нови възможности и създаващ идеи.',
    strategist: 'Стратегически агент, оценяващ потенциал, рискове и приоритизиращ.',
  }

  const agents = await db.agent.findMany({
    where: { isActive: true },
  })

  let resetCount = 0
  for (const agent of agents) {
    // Първо опит: намери точен съвпадение по име
    const exactMatch = Object.values(defaultPrompts).find(p => p.name === agent.name)
    if (exactMatch) {
      await db.agent.update({
        where: { id: agent.id },
        data: { systemPrompt: exactMatch.prompt },
      })
      resetCount++
      continue
    }

    // Втори опит: намери по домейн + роля
    const domainRoleMatch = Object.values(defaultPrompts).find(
      p => p.domain === agent.domain && p.role === agent.role
    )
    if (domainRoleMatch) {
      await db.agent.update({
        where: { id: agent.id },
        data: { systemPrompt: domainRoleMatch.prompt },
      })
      resetCount++
      continue
    }

    // Трети опит: генеричен промпт по роля
    const genericPrompt = genericPrompts[agent.role]
    if (genericPrompt) {
      await db.agent.update({
        where: { id: agent.id },
        data: { systemPrompt: genericPrompt },
      })
      resetCount++
    }
  }

  return NextResponse.json({
    success: true,
    resetCount,
    message: `Промптовете на ${resetCount} агента са върнати към оригиналните.`,
  })
}
