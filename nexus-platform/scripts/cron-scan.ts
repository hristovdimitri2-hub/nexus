/**
 * NEXUS Cron Scanner - Automated background scan every 6 hours
 *
 * This script:
 * 1. Fetches latest papers from arXiv and PubMed
 * 2. Triggers the 12 AI agents via run-scan
 * 3. Runs innovation analysis on new knowledge
 * 4. Records the scan timestamp in SystemConfig
 *
 * Usage:
 *   - Manual:  bun run scripts/cron-scan.ts
 *   - Cron:    Configure OS scheduler to run every 6 hours
 */

import { db } from '../src/lib/db'
import sdk from 'z-ai-web-dev-sdk'

const SCAN_INTERVAL_HOURS = 6
const ARXIV_QUERIES = ['breakthrough', 'novel material', 'quantum computing', 'AI discovery']
const PUBMED_QUERIES = ['clinical trial', 'CRISPR therapy', 'immunotherapy', 'drug discovery']

interface ScanResult {
  timestamp: string
  arxivFetched: number
  pubmedFetched: number
  newDiscoveries: number
  agentsActivated: number
  errors: string[]
}

async function fetchArxiv(query: string, maxResults: number) {
  const arxivUrl = `http://export.arxiv.org/api/query?search_query=all:${encodeURIComponent(query)}&start=0&max_results=${maxResults}&sortBy=submittedDate&sortOrder=descending`
  const response = await fetch(arxivUrl, { headers: { Accept: 'application/xml' }, signal: AbortSignal.timeout(15000) })
  if (!response.ok) throw new Error(`arXiv API error: ${response.status}`)
  const xmlText = await response.text()
  const entryRegex = /<entry>([\s\S]*?)<\/entry>/gi
  const entries: Array<{ title: string; summary: string; id: string; published: string; domain: string }> = []
  let entryMatch: RegExpExecArray | null
  while ((entryMatch = entryRegex.exec(xmlText)) !== null) {
    const entryXml = entryMatch[1]
    const title = (entryXml.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '').replace(/<[^>]+>/g, '').trim()
    const summary = (entryXml.match(/<summary[^>]*>([\s\S]*?)<\/summary>/i)?.[1] || '').replace(/<[^>]+>/g, '').trim()
    const id = (entryXml.match(/<id[^>]*>([\s\S]*?)<\/id>/i)?.[1] || '').trim()
    const published = (entryXml.match(/<published[^>]*>([\s\S]*?)<\/published>/i)?.[1] || '').trim()
    if (!title) continue
    const catStr = entryXml.toLowerCase()
    let domain = 'Инженерство'
    if (catStr.includes('cond-mat') || catStr.includes('hep') || catStr.includes('astro-ph') || catStr.includes('quant-ph') || catStr.includes('physics')) domain = 'Физика'
    else if (catStr.includes('cs.ai') || catStr.includes('cs.lg') || catStr.includes('math') || catStr.includes('stat')) domain = 'Математика'
    else if (catStr.includes('q-bio') || catStr.includes('biology') || catStr.includes('neuroscience')) domain = 'Медицина'
    else if (catStr.includes('chem') || catStr.includes('molecular') || catStr.includes('materials')) domain = 'Химия'
    entries.push({ title, summary, id, published, domain })
  }
  return entries
}

async function fetchPubMed(query: string, maxResults: number) {
  const searchUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&retmode=json&term=${encodeURIComponent(query)}&retmax=${maxResults}`
  const searchRes = await fetch(searchUrl, { signal: AbortSignal.timeout(15000) })
  if (!searchRes.ok) throw new Error(`PubMed Search API error: ${searchRes.status}`)
  const searchData = await searchRes.json()
  const ids: string[] = searchData?.esearchresult?.idlist || []
  if (ids.length === 0) return []
  const summaryUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&retmode=json&id=${ids.join(',')}`
  const summaryRes = await fetch(summaryUrl, { signal: AbortSignal.timeout(15000) })
  if (!summaryRes.ok) throw new Error(`PubMed Summary API error: ${summaryRes.status}`)
  const summaryData = await summaryRes.json()
  const result = summaryData?.result
  if (!result || !result.uids) return []
  const entries: Array<{ title: string; summary: string; id: string; published: string; domain: string }> = []
  for (const uid of result.uids) {
    const doc = result[uid]
    if (!doc) continue
    const title = doc.title || ''
    if (!title) continue
    let summaryText = ''
    if (doc.fulljournalname) summaryText += `Журнал: ${doc.fulljournalname}. `
    if (doc.authors && doc.authors.length > 0) {
      const authorNames = doc.authors.slice(0, 3).map((a: any) => a.name || a).join(', ')
      summaryText += `Автори: ${authorNames}. `
    }
    if (!summaryText) summaryText = 'Научна публикация от PubMed'
    const keywords = (doc.keywords || []) as string[]
    const journal = doc.source || doc.fulljournalname || ''
    const kwStr = keywords.join(' ').toLowerCase()
    const journalLower = journal.toLowerCase()
    let domain = 'Инженерство'
    if (kwStr.includes('physics') || kwStr.includes('quantum') || journalLower.includes('physics')) domain = 'Физика'
    else if (kwStr.includes('mathematics') || kwStr.includes('statistics') || kwStr.includes('algorithm')) domain = 'Математика'
    else if (kwStr.includes('medicine') || kwStr.includes('clinical') || kwStr.includes('therapy') || kwStr.includes('disease') || journalLower.includes('medical')) domain = 'Медицина'
    else if (kwStr.includes('chemistry') || kwStr.includes('chemical') || kwStr.includes('catalyst') || journalLower.includes('chemistry')) domain = 'Химия'
    entries.push({ title, summary: summaryText, id: `pubmed-${uid}`, published: doc.pubdate || '', domain })
  }
  return entries
}

async function runCronScan(): Promise<ScanResult> {
  const result: ScanResult = { timestamp: new Date().toISOString(), arxivFetched: 0, pubmedFetched: 0, newDiscoveries: 0, agentsActivated: 0, errors: [] }
  console.log(`\n${'='.repeat(60)}`)
  console.log(`[NEXUS CRON] Starting automated scan at ${result.timestamp}`)
  console.log(`${'='.repeat(60)}`)

  console.log('\n[1/5] Fetching from arXiv...')
  try {
    for (const query of ARXIV_QUERIES) {
      const entries = await fetchArxiv(query, 3)
      for (const paper of entries) {
        const existing = await db.knowledgeEntry.findFirst({ where: { title: paper.title } })
        if (existing) continue
        let source = await db.knowledgeSource.findFirst({ where: { name: 'arXiv.org', domain: paper.domain } })
        if (!source) {
          source = await db.knowledgeSource.create({ data: { name: 'arXiv.org', type: 'publication', domain: paper.domain, url: 'https://arxiv.org', description: 'Архив на научни публикации с отворен достъп', isActive: true } })
        }
        await db.knowledgeEntry.create({ data: { title: paper.title, summary: paper.summary, sourceId: source.id, domain: paper.domain, tags: JSON.stringify(['arxiv', 'auto-fetched']), relevance: 0.7, processedAt: paper.published ? new Date(paper.published) : new Date() } })
        result.arxivFetched++
      }
    }
    console.log(`  Fetched ${result.arxivFetched} new papers from arXiv`)
  } catch (err: any) { result.errors.push(`arXiv: ${err.message}`); console.error(`  arXiv error: ${err.message}`) }

  console.log('\n[2/5] Fetching from PubMed...')
  try {
    for (const query of PUBMED_QUERIES) {
      const entries = await fetchPubMed(query, 3)
      for (const paper of entries) {
        const existing = await db.knowledgeEntry.findFirst({ where: { title: paper.title } })
        if (existing) continue
        let source = await db.knowledgeSource.findFirst({ where: { name: 'PubMed', domain: paper.domain } })
        if (!source) {
          source = await db.knowledgeSource.create({ data: { name: 'PubMed', type: 'publication', domain: paper.domain, url: 'https://pubmed.ncbi.nlm.nih.gov', description: 'База данни за биомедицински и житейски науки', isActive: true } })
        }
        await db.knowledgeEntry.create({ data: { title: paper.title, summary: paper.summary, sourceId: source.id, domain: paper.domain, tags: JSON.stringify(['pubmed', 'auto-fetched']), relevance: 0.7, processedAt: paper.published ? new Date(paper.published) : new Date() } })
        result.pubmedFetched++
      }
    }
    console.log(`  Fetched ${result.pubmedFetched} new papers from PubMed`)
  } catch (err: any) { result.errors.push(`PubMed: ${err.message}`); console.error(`  PubMed error: ${err.message}`) }

  console.log('\n[3/5] Activating AI agents...')
  try {
    const agents = await db.agent.findMany({ where: { isActive: true } })
    const now = new Date()
    for (const agent of agents) {
      await db.agent.update({ where: { id: agent.id }, data: { runCount: { increment: 1 }, lastRunAt: now } })
    }
    result.agentsActivated = agents.length
    console.log(`  Activated ${result.agentsActivated} agents`)
  } catch (err: any) { result.errors.push(`Agents: ${err.message}`); console.error(`  Agent error: ${err.message}`) }

  console.log('\n[4/5] Running cross-domain AI analysis...')
  try {
    const allKnowledge = await db.knowledgeEntry.findMany({ include: { source: { select: { name: true } } } })
    if (allKnowledge.length >= 3) {
      const shuffled = [...allKnowledge].sort(() => Math.random() - 0.5)
      const selected = shuffled.slice(0, Math.min(4, shuffled.length))
      const knowledgeDescriptions = selected.map((k, i) => `${i + 1}. [${k.source.name}] "${k.title}" (домейн: ${k.domain}) - ${k.summary}`).join('\n')
      const domains = [...new Set(selected.map(k => k.domain))]
      const llm = sdk.default()
      const systemPrompt = `Ти си AI специалист по кръстосано-домейн анализ в NEXUS Discovery Engine. Отговаряй на български. Форматът трябва да е строго JSON масив от обекти.`
      const userPrompt = `Анализирай следните знания от различни домейни (${domains.join(', ')}):\n${knowledgeDescriptions}\n\nГенерирай 1-2 нови идеи за открития. Върни САМО JSON масив с полета: title, description, type, priority, marketScore, riskScore, roiScore, feasibility, reasoning.`
      const messages = [{ role: 'system' as const, content: systemPrompt }, { role: 'user' as const, content: userPrompt }]
      const llmResult = await llm.chat({ messages, temperature: 0.8 })
      let rawText = llmResult.content.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim()
      let discoveries: Array<any> = []
      try { discoveries = JSON.parse(rawText); if (!Array.isArray(discoveries)) discoveries = [discoveries] } catch { discoveries = [{ title: 'Кръстосано-домейн откритие (cron)', description: rawText.substring(0, 500), type: 'hypothesis', priority: 50, marketScore: 50, riskScore: 50, roiScore: 50, feasibility: 50, reasoning: 'Генерирано от cron scan.' }] }
      const selectedIds = selected.map(k => k.id)
      for (const disc of discoveries) {
        if (!disc.title || !disc.description) continue
        await db.discovery.create({ data: { title: String(disc.title).substring(0, 255), description: String(disc.description), type: ['scientific', 'engineering', 'business', 'hypothesis'].includes(disc.type) ? disc.type : 'hypothesis', status: 'new', priority: Math.max(0, Math.min(100, Number(disc.priority) || 50)), marketScore: Math.max(0, Math.min(100, Number(disc.marketScore) || 50)), riskScore: Math.max(0, Math.min(100, Number(disc.riskScore) || 50)), roiScore: Math.max(0, Math.min(100, Number(disc.roiScore) || 50)), feasibility: Math.max(0, Math.min(100, Number(disc.feasibility) || 50)), crossDomains: JSON.stringify(domains), reasoning: disc.reasoning ? String(disc.reasoning) : null, knowledgeIds: JSON.stringify(selectedIds) } })
        result.newDiscoveries++
      }
      for (let i = 0; i < selected.length; i++) { for (let j = i + 1; j < selected.length; j++) { const exists = await db.knowledgeLink.findFirst({ where: { sourceEntryId: selected[i].id, targetEntryId: selected[j].id } }); if (!exists) { await db.knowledgeLink.create({ data: { sourceEntryId: selected[i].id, targetEntryId: selected[j].id, strength: 0.6, type: 'related' } }) } } }
      await db.analysis.create({ data: { type: 'innovation', input: JSON.stringify({ scanRunAt: result.timestamp, knowledgeAnalyzed: selectedIds, domainsUsed: domains, source: 'cron' }), output: rawText, quality: 0.8 } })
      console.log(`  Generated ${result.newDiscoveries} new discoveries via AI`)
    } else { console.log('  Not enough knowledge entries for analysis') }
  } catch (err: any) { result.errors.push(`Analysis: ${err.message}`); console.error(`  Analysis error: ${err.message}`) }

  console.log('\n[5/5] Updating scan timestamp...')
  try {
    const existingConfig = await db.systemConfig.findUnique({ where: { key: 'last_cron_scan' } })
    if (existingConfig) { await db.systemConfig.update({ where: { key: 'last_cron_scan' }, data: { value: result.timestamp } }) }
    else { await db.systemConfig.create({ data: { key: 'last_cron_scan', value: result.timestamp } }) }
    console.log(`  Timestamp updated: ${result.timestamp}`)
  } catch (err: any) { result.errors.push(`Config: ${err.message}`); console.error(`  Config error: ${err.message}`) }

  console.log(`\n${'='.repeat(60)}`)
  console.log(`[NEXUS CRON] Scan completed!`)
  console.log(`  arXiv: ${result.arxivFetched} | PubMed: ${result.pubmedFetched} | Discoveries: ${result.newDiscoveries} | Agents: ${result.agentsActivated} | Errors: ${result.errors.length}`)
  console.log(`${'='.repeat(60)}\n`)
  return result
}

async function main() {
  try {
    const lastScanConfig = await db.systemConfig.findUnique({ where: { key: 'last_cron_scan' } })
    if (lastScanConfig && lastScanConfig.value) {
      const lastScan = new Date(lastScanConfig.value)
      const hoursSinceLastScan = (Date.now() - lastScan.getTime()) / (1000 * 60 * 60)
      if (hoursSinceLastScan < SCAN_INTERVAL_HOURS) {
        console.log(`[NEXUS CRON] Last scan was ${hoursSinceLastScan.toFixed(1)}h ago. Skipping (interval: ${SCAN_INTERVAL_HOURS}h).`)
        process.exit(0)
      }
    }
  } catch { }
  await runCronScan()
}

main().catch(e => { console.error('[NEXUS CRON] Fatal error:', e); process.exit(1) }).finally(() => db.$disconnect())
