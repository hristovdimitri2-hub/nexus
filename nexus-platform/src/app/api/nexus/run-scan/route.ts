import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import sdk from 'z-ai-web-dev-sdk'
import { emitNexusEvent } from '@/lib/ws-emit'

export async function POST(_req: NextRequest) {
  try {
    const now = new Date()

    // Стъпка 1: Маркиране на всички активни източници като синхронизирани
    const sourcesUpdate = await db.knowledgeSource.updateMany({
      where: { isActive: true },
      data: { lastSyncAt: now },
    })
    const scansRun = sourcesUpdate.count

    // Стъпка 2: Инкрементиране на броя изпълнения и обновяване на lastRunAt за всички активни агенти
    const activeAgents = await db.agent.findMany({
      where: { isActive: true },
    })

    for (const agent of activeAgents) {
      await db.agent.update({
        where: { id: agent.id },
        data: {
          runCount: { increment: 1 },
          lastRunAt: now,
        },
      })
    }
    const agentsActive = activeAgents.length

    // Стъпка 3: Избор на случайни знания за кръстосано-домейн анализ
    const allKnowledge = await db.knowledgeEntry.findMany({
      include: {
        source: { select: { name: true } },
      },
    })

    let newDiscoveriesCount = 0

    if (allKnowledge.length >= 3) {
      // Взимаме 3-4 случайни записи, като подреждаме псевдослучайно
      const shuffled = [...allKnowledge].sort(() => Math.random() - 0.5)
      const selected = shuffled.slice(0, Math.min(4, shuffled.length))

      const knowledgeDescriptions = selected.map((k, i) => {
        return `${i + 1}. [${k.source.name}] "${k.title}" (домейн: ${k.domain}) — ${k.summary}`
      }).join('\n')

      const domains = [...new Set(selected.map(k => k.domain))]
      const domainsList = domains.join(', ')

      const llm = sdk.default()

      const systemPrompt = `Ти си AI специалист по кръстосано-домейн анализ в NEXUS Discovery Engine. Твоята задача е да идентифицираш връзки между различни научни области и да генерираш нови идеи за иновации. Отговаряй винаги на български език. Форматът на отговора трябва да е строго JSON масив от обекти.`

      const userPrompt = `Анализирай следните знания от различни домейни (${domainsList}) и намери връзки между тях:

${knowledgeDescriptions}

Генерирай 1 до 2 нови идеи за открития/иновации, които възникват от пресечната точка на тези знания. 

Върни ОТГОВОРА САМО като JSON масив, без markdown блокове, без допълнителен текст. Всеки обект трябва да има точно следните полета:
- "title": кратко заглавие на идеята
- "description": детайлно описание на иновацията (2-3 изречения)
- "type": един от "scientific", "engineering", "business", "hypothesis"
- "priority": число от 0 до 100
- "marketScore": число от 0 до 100
- "riskScore": число от 0 до 100
- "roiScore": число от 0 до 100
- "feasibility": число от 0 до 100
- "reasoning": обосновка защо тази иновация е ценна (2-3 изречения)`

      const messages = [
        { role: 'system' as const, content: systemPrompt },
        { role: 'user' as const, content: userPrompt },
      ]

      const result = await llm.chat({ messages, temperature: 0.8 })
      let rawText = result.content.trim()

      // Почистване на markdown блокове ако има
      rawText = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim()

      let discoveries: Array<{
        title: string
        description: string
        type: string
        priority: number
        marketScore: number
        riskScore: number
        roiScore: number
        feasibility: number
        reasoning: string
      }> = []

      try {
        discoveries = JSON.parse(rawText)
        if (!Array.isArray(discoveries)) {
          discoveries = [discoveries]
        }
      } catch {
        // Ако парсването провали, създаваме едно откритие от суровия текст
        discoveries = [{
          title: 'Кръстосано-домейн откритие',
          description: rawText.substring(0, 500),
          type: 'hypothesis',
          priority: 50,
          marketScore: 50,
          riskScore: 50,
          roiScore: 50,
          feasibility: 50,
          reasoning: 'Генерирано от AI кръстосано-домейн анализ на ' + selected.length + ' знания.',
        }]
      }

      const selectedIds = selected.map(k => k.id)

      for (const disc of discoveries) {
        if (!disc.title || !disc.description) continue

        await db.discovery.create({
          data: {
            title: String(disc.title).substring(0, 255),
            description: String(disc.description),
            type: ['scientific', 'engineering', 'business', 'hypothesis'].includes(disc.type)
              ? disc.type
              : 'hypothesis',
            status: 'new',
            priority: Math.max(0, Math.min(100, Number(disc.priority) || 50)),
            marketScore: Math.max(0, Math.min(100, Number(disc.marketScore) || 50)),
            riskScore: Math.max(0, Math.min(100, Number(disc.riskScore) || 50)),
            roiScore: Math.max(0, Math.min(100, Number(disc.roiScore) || 50)),
            feasibility: Math.max(0, Math.min(100, Number(disc.feasibility) || 50)),
            crossDomains: JSON.stringify(domains),
            reasoning: disc.reasoning ? String(disc.reasoning) : null,
            knowledgeIds: JSON.stringify(selectedIds),
          },
        })
        newDiscoveriesCount++
      }

      // Създаване на връзки между анализираните знания
      for (let i = 0; i < selected.length; i++) {
        for (let j = i + 1; j < selected.length; j++) {
          const exists = await db.knowledgeLink.findFirst({ where: { sourceEntryId: selected[i].id, targetEntryId: selected[j].id } })
          if (!exists) {
            await db.knowledgeLink.create({
              data: {
                sourceEntryId: selected[i].id,
                targetEntryId: selected[j].id,
                strength: 0.6,
                type: 'related',
              },
            })
          }
        }
      }

      // Стъпка 5: Създаване на запис за анализ от тип 'innovation'
      await db.analysis.create({
        data: {
          type: 'innovation',
          input: JSON.stringify({
            scanRunAt: now.toISOString(),
            knowledgeAnalyzed: selectedIds,
            domainsUsed: domains,
          }),
          output: rawText,
          quality: 0.8,
        },
      })
    } else {
      // Няма достатъчно знания за анализ
      await db.analysis.create({
        data: {
          type: 'innovation',
          input: JSON.stringify({
            scanRunAt: now.toISOString(),
            knowledgeAnalyzed: [],
            note: 'Недостатъчно знания за кръстосано-домейн анализ',
          }),
          output: 'Недостатъчно знания в базата данни за провеждане на кръстосано-домейн анализ. Необходими са поне 3 записа.',
          quality: 0,
        },
      })
    }

    // Emit WebSocket notification (fire-and-forget)
    emitNexusEvent('scan_complete', { newDiscoveries: newDiscoveriesCount, agentsActive })

    return NextResponse.json({
      scansRun,
      newDiscoveries: newDiscoveriesCount,
      agentsActive,
      timestamp: now.toISOString(),
    })
  } catch (error) {
    console.error('Грешка при сканиране на NEXUS:', error)
    return NextResponse.json(
      { error: 'Възникна грешка при изпълнение на сканиращия цикъл на NEXUS' },
      { status: 500 }
    )
  }
}
