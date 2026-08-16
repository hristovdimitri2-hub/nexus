import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { emitNexusEvent } from '@/lib/ws-emit'

// Хевристика за определяне на домейн въз основа на категории и ключови думи
function mapDomainToBulgarian(categories: string[]): string {
  const catStr = categories.join(' ').toLowerCase()

  if (catStr.includes('cond-mat') || catStr.includes('hep') || catStr.includes('astro-ph') || catStr.includes('quant-ph') || catStr.includes('physics')) {
    return 'Физика'
  }
  if (catStr.includes('cs.ai') || catStr.includes('cs.lg') || catStr.includes('cs.cv') || catStr.includes('cs.cl') || catStr.includes('math') || catStr.includes('stat')) {
    return 'Математика'
  }
  if (catStr.includes('q-bio') || catStr.includes('biology') || catStr.includes('neuroscience') || catStr.includes('genomics')) {
    return 'Медицина'
  }
  if (catStr.includes('chem') || catStr.includes('molecular') || catStr.includes('materials')) {
    return 'Химия'
  }

  return 'Инженерство'
}

// Хевристика за определяне на домейн въз основа на ключови думи за PubMed
function mapPubMedDomainToBulgarian(keywords: string[], journal: string): string {
  const kwStr = keywords.join(' ').toLowerCase()
  const journalLower = journal.toLowerCase()

  if (kwStr.includes('physics') || kwStr.includes('quantum') || journalLower.includes('physics') || journalLower.includes('astronomy')) {
    return 'Физика'
  }
  if (kwStr.includes('mathematics') || kwStr.includes('statistics') || kwStr.includes('algorithm') || kwStr.includes('optimization')) {
    return 'Математика'
  }
  if (kwStr.includes('medicine') || kwStr.includes('clinical') || kwStr.includes('therapy') || kwStr.includes('patient') || kwStr.includes('disease') || journalLower.includes('medical') || journalLower.includes('clinical') || journalLower.includes('lancet') || journalLower.includes('medicine')) {
    return 'Медицина'
  }
  if (kwStr.includes('chemistry') || kwStr.includes('chemical') || kwStr.includes('catalyst') || kwStr.includes('molecular') || journalLower.includes('chemistry') || journalLower.includes('chemical')) {
    return 'Химия'
  }

  return 'Инженерство'
}

// Извличане на текст от XML таг чрез прост regex
function extractTag(xml: string, tag: string): string {
  const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i')
  const match = xml.match(regex)
  if (!match) return ''
  return match[1]
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

// Извличане на всички стойности от даден таг (за категории)
function extractAllTags(xml: string, tag: string): string[] {
  const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'ig')
  const results: string[] = []
  let match: RegExpExecArray | null
  while ((match = regex.exec(xml)) !== null) {
    const val = match[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
    if (val) results.push(val)
  }
  return results
}

// ===== PubMed fetching =====
async function fetchPubMed(query: string, maxResults: number) {
  // Стъпка 1: Търсене в PubMed за ID-та
  const searchUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&retmode=json&term=${encodeURIComponent(query)}&retmax=${maxResults}`

  const searchRes = await fetch(searchUrl, {
    signal: AbortSignal.timeout(15000),
  })
  if (!searchRes.ok) {
    throw new Error(`PubMed Search API върна грешка: ${searchRes.status}`)
  }
  const searchData = await searchRes.json()
  const ids: string[] = searchData?.esearchresult?.idlist || []

  if (ids.length === 0) {
    return []
  }

  // Стъпка 2: Извличане на детайли за намерените статии
  const summaryUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&retmode=json&id=${ids.join(',')}`
  const summaryRes = await fetch(summaryUrl, {
    signal: AbortSignal.timeout(15000),
  })
  if (!summaryRes.ok) {
    throw new Error(`PubMed Summary API върна грешка: ${summaryRes.status}`)
  }
  const summaryData = await summaryRes.json()
  const result = summaryData?.result

  if (!result || !result.uids) return []

  const entries: Array<{
    title: string
    summary: string
    id: string
    published: string
    domain: string
    keywords: string[]
  }> = []

  for (const uid of result.uids) {
    const doc = result[uid]
    if (!doc) continue

    const title = doc.title || ''
    // PubMed doesn't always have a summary; build from available fields
    const summary = [
      doc.title ? '' : null,
    ].filter(Boolean).join(' ') || (doc.source ? `Източник: ${doc.source}` : 'Няма налично резюме.')

    // Try to use fulltitle or title
    const fullTitle = doc.title || ''

    // Build summary from available data
    let summaryText = ''
    if (doc.fulljournalname) summaryText += `Журнал: ${doc.fulljournalname}. `
    if (doc.volume && doc.pages) summaryText += `Том ${doc.volume}, стр. ${doc.pages}. `
    if (doc.authors && doc.authors.length > 0) {
      const authorNames = doc.authors.slice(0, 3).map((a: any) => a.name || a).join(', ')
      summaryText += `Автори: ${authorNames}. `
    }
    if (!summaryText) summaryText = 'Научна публикация от PubMed'

    const pubDate = doc.pubdate || ''
    const keywords = (doc.keywords || []) as string[]
    const journal = doc.source || doc.fulljournalname || ''
    const domain = mapPubMedDomainToBulgarian(keywords, journal)

    entries.push({
      title: fullTitle,
      summary: summaryText,
      id: `pubmed-${uid}`,
      published: pubDate,
      domain,
      keywords: [...keywords, journal],
    })
  }

  return entries
}

// ===== arXiv fetching =====
async function fetchArxiv(query: string, maxResults: number) {
  const arxivUrl = `http://export.arxiv.org/api/query?search_query=all:${encodeURIComponent(query)}&start=0&max_results=${maxResults}&sortBy=submittedDate&sortOrder=descending`

  const response = await fetch(arxivUrl, {
    headers: { 'Accept': 'application/xml' },
    signal: AbortSignal.timeout(15000),
  })
  if (!response.ok) {
    throw new Error(`arXiv API върна грешка: ${response.status} ${response.statusText}`)
  }
  const xmlText = await response.text()

  const entryRegex = /<entry>([\s\S]*?)<\/entry>/gi
  const entries: Array<{
    title: string
    summary: string
    id: string
    published: string
    categories: string[]
    domain: string
  }> = []

  let entryMatch: RegExpExecArray | null
  while ((entryMatch = entryRegex.exec(xmlText)) !== null) {
    const entryXml = entryMatch[1]
    const title = extractTag(entryXml, 'title')
    const summary = extractTag(entryXml, 'summary')
    const id = extractTag(entryXml, 'id')
    const published = extractTag(entryXml, 'published')
    const categories = extractAllTags(entryXml, 'category').map(c => {
      const termMatch = c.match(/term="([^"]+)"/)
      return termMatch ? termMatch[1] : c
    }).filter(c => c.length > 0)

    if (!title) continue

    const domain = mapDomainToBulgarian(categories)
    entries.push({ title, summary, id, published, categories, domain })
  }

  return entries
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const query: string = body.query || 'breakthrough'
    const maxResults: number = body.maxResults || 5
    const source: string = body.source || 'arxiv'

    let entries: Array<{
      title: string
      summary: string
      id: string
      published: string
      domain: string
      tags: string[]
    }>
    let sourceName: string

    if (source === 'pubmed') {
      const pubmedEntries = await fetchPubMed(query, maxResults)
      entries = pubmedEntries.map(e => ({
        title: e.title,
        summary: e.summary,
        id: e.id,
        published: e.published,
        domain: e.domain,
        tags: e.keywords,
      }))
      sourceName = 'PubMed'
    } else {
      const arxivEntries = await fetchArxiv(query, maxResults)
      entries = arxivEntries.map(e => ({
        title: e.title,
        summary: e.summary,
        id: e.id,
        published: e.published,
        domain: e.domain,
        tags: (e as any).categories || [],
      }))
      sourceName = 'arXiv.org'
    }

    if (entries.length === 0) {
      return NextResponse.json({
        fetched: 0,
        entries: [],
        message: `Не бяха намерени резултати от ${sourceName} за зададеното запитване.`,
      })
    }

    // Записване в базата данни
    const createdEntries: Array<{
      id: string
      title: string
      summary: string
      domain: string
    }> = []

    const domainToSourceId: Record<string, string> = {}

    for (const paper of entries) {
      if (!domainToSourceId[paper.domain]) {
        let existingSource = await db.knowledgeSource.findFirst({
          where: { name: sourceName, domain: paper.domain, type: 'publication' },
        })
        if (!existingSource) {
          existingSource = await db.knowledgeSource.create({
            data: {
              name: sourceName,
              type: 'publication',
              domain: paper.domain,
              url: source === 'pubmed' ? 'https://pubmed.ncbi.nlm.nih.gov' : 'https://arxiv.org',
              description: source === 'pubmed'
                ? 'База данни за биомедицински и житейски науки'
                : 'Архив на научни публикации с отворен достъп',
              isActive: true,
            },
          })
        }
        domainToSourceId[paper.domain] = existingSource.id
      }

      const sourceId = domainToSourceId[paper.domain]

      const entry = await db.knowledgeEntry.create({
        data: {
          title: paper.title,
          summary: paper.summary,
          sourceId,
          domain: paper.domain,
          tags: JSON.stringify(paper.tags),
          relevance: 0.7,
          processedAt: paper.published ? new Date(paper.published) : new Date(),
        },
      })

      createdEntries.push({
        id: entry.id,
        title: entry.title,
        summary: entry.summary,
        domain: entry.domain,
      })
    }

    // Създаване на KnowledgeLinks между записи със споделени тагове/домейни
    let linksCreated = 0
    for (let i = 0; i < createdEntries.length; i++) {
      for (let j = i + 1; j < createdEntries.length; j++) {
        const a = createdEntries[i]
        const b = createdEntries[j]
        const sameDomain = a.domain === b.domain

        const aTags = entries[i]?.tags || []
        const bTags = entries[j]?.tags || []
        const sharedTags = aTags.some((t: string) => bTags.includes(t))

        if (sameDomain || sharedTags) {
          const exists = await db.knowledgeLink.findFirst({
            where: {
              OR: [
                { sourceEntryId: a.id, targetEntryId: b.id },
                { sourceEntryId: b.id, targetEntryId: a.id },
              ],
            },
          })
          if (!exists) {
            await db.knowledgeLink.create({
              data: {
                sourceEntryId: a.id,
                targetEntryId: b.id,
                strength: 0.5,
                type: 'related',
              },
            })
            linksCreated++
          }
        }
      }
    }

    emitNexusEvent('knowledge_fetched', { count: createdEntries.length, source: sourceName })

    return NextResponse.json({
      fetched: createdEntries.length,
      entries: createdEntries,
      message: `Успешно извлечени ${createdEntries.length} публикации от ${sourceName}. Създадени ${linksCreated} връзки между тях.`,
    })
  } catch (error: any) {
    console.error(`Грешка при извличане:`, error)
    return NextResponse.json(
      { error: error.message || 'Възникна неочаквана грешка при извличане на външни публикации' },
      { status: 500 }
    )
  }
}
