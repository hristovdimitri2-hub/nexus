import { db } from '../src/lib/db'

const SOURCES = [
  { name: 'arXiv.org', type: 'publication', domain: 'Физика', url: 'https://arxiv.org' },
  { name: 'PubMed Central', type: 'publication', domain: 'Медицина', url: 'https://pubmed.ncbi.nlm.nih.gov' },
  { name: 'EPO Patents', type: 'patent', domain: 'Инженерство', url: 'https://worldwide.espacenet.com' },
  { name: 'Nature', type: 'publication', domain: 'Химия', url: 'https://nature.com' },
  { name: 'IEEE Xplore', type: 'publication', domain: 'Инженерство', url: 'https://ieeexplore.ieee.org' },
  { name: 'arXiv Math', type: 'publication', domain: 'Математика', url: 'https://arxiv.org/archive/math' },
]

const KNOWLEDGE_ENTRIES = [
  {
    title: 'Нов суперпроводник при стайна температура под високо налягане',
    summary: 'Екип от Университета на Рочестър докладва за хидридни материали с Tc над 15°C при 1 GPa налягане, значително подобрение спрямо предишни резултати.',
    domain: 'Физика',
    tags: JSON.stringify(['superconductor', 'high-pressure', 'materials-science']),
    relevance: 0.92,
  },
  {
    title: 'AI-оптимизиран катализатор за водородно гориво',
    summary: 'Машинно обучение е използвано за откриване на нов合金ен катализатор, който намалява необходимата енергия за разделяне на вода с 40%.',
    domain: 'Химия',
    tags: JSON.stringify(['catalysis', 'hydrogen', 'machine-learning']),
    relevance: 0.88,
  },
  {
    title: 'Биоразградими електронни компоненти',
    summary: 'Нов полимерен материал позволява създаването на транзистори, които се разграждат напълно в околната среда след 30 дни.',
    domain: 'Инженерство',
    tags: JSON.stringify(['biodegradable', 'electronics', 'polymers']),
    relevance: 0.85,
  },
  {
    title: 'Квантови изчисления за оптимизация на вериги за доставки',
    summary: 'Hybrid quantum-classical алгоритъм постига 23% подобрение в оптимизацията на логистични маршрути спрямо чисто класически подходи.',
    domain: 'Математика',
    tags: JSON.stringify(['quantum-computing', 'optimization', 'supply-chain']),
    relevance: 0.79,
  },
  {
    title: 'CRISPR-базирана терапия за автоимунни заболявания',
    summary: 'Фаза 2 клинично изпитване показва 67% ремисия при пациенти с лупус чрез прецизно редактиране на T-клетки.',
    domain: 'Медицина',
    tags: JSON.stringify(['CRISPR', 'immunotherapy', 'clinical-trial']),
    relevance: 0.95,
  },
  {
    title: 'Твърдотелни батерии с графен анод',
    summary: 'Нов композитен материал на базата на графен увеличава енергийната плътност на твърдотелни батерии 2.5 пъти, със стабилност над 1000 цикъла.',
    domain: 'Химия',
    tags: JSON.stringify(['solid-state-battery', 'graphene', 'energy-storage']),
    relevance: 0.91,
  },
  {
    title: 'Метаматериали за невидимост в микровълновия диапазон',
    summary: 'Нов дизайн на метаматериални панели постига 99.2% абсорбция на микровълни в честотния диапазон 2-18 GHz с дебелина под 2mm.',
    domain: 'Физика',
    tags: JSON.stringify(['metamaterials', 'stealth', 'microwave']),
    relevance: 0.76,
  },
  {
    title: 'Digital Twin за прогнозиране на структурна умора',
    summary: 'AI-driven digital twin система прогнозира пукнатини в метални конструкции с 94% точност 72 часа предварително.',
    domain: 'Инженерство',
    tags: JSON.stringify(['digital-twin', 'predictive-maintenance', 'AI']),
    relevance: 0.83,
  },
]

// === 12 AI AGENTS ===
const AGENTS = [
  // Original 6 agents
  { name: 'Нексус-Физик', domain: 'Физика', role: 'researcher', systemPrompt: 'Експерт физик, анализиращ научни публикации и откриващ нови физични феномени. Специализиран в кондензирана материя, квантова механика и метаматериали.' },
  { name: 'Нексус-Химик', domain: 'Химия', role: 'researcher', systemPrompt: 'Експерт химик, анализиращ нови материали и химични процеси с фокус върху индустриална приложимост. Специализиран в катализатори, енергийни материали и полимери.' },
  { name: 'Нексус-Инженер', domain: 'Инженерство', role: 'innovator', systemPrompt: 'Инновативен инженер, преобразуващ научни открития в практични инженерни решения. Специализиран в електроника, материали и digital twin технологии.' },
  { name: 'Нексус-Математик', domain: 'Математика', role: 'analyst', systemPrompt: 'Математик, специализиран в оптимизационни алгоритми и количествен анализ. Експерт в квантови изчисления и логистична оптимизация.' },
  { name: 'Нексус-Медик', domain: 'Медицина', role: 'researcher', systemPrompt: 'Медицински изследовател, следящ клинични изпитвания и откриващ нови терапевтични възможности. Специализиран в CRISPR, имунотерапия и прецизна медицина.' },
  { name: 'Нексус-Стратег', domain: 'Бизнес', role: 'strategist', systemPrompt: 'Бизнес стратег, оценяващ пазарен потенциал, рискове и възвръщаемост. Експерт в комерсиализация на технологии и инвестиционен анализ.' },
  // 6 new agents for full 12-agent coverage
  { name: 'Нексус-Астрофизик', domain: 'Физика', role: 'analyst', systemPrompt: 'Астрофизик, анализиращ космически феномени и откриващ приложения на астрофизични открития в инженерството. Специализиран в гравитационни вълни и екзопланети.' },
  { name: 'Нексус-Биотехнолог', domain: 'Химия', role: 'innovator', systemPrompt: 'Биотехнолог, работещ на границата между химия и биология. Открива нови биоматериали, биокатализатори и устойчиви химични процеси.' },
  { name: 'Нексус-Роботик', domain: 'Инженерство', role: 'analyst', systemPrompt: 'Експерт по роботика и автоматизация, анализиращ тенденции в автономни системи. Специализиран в AI-управлявани роботи и индустриална автоматизация.' },
  { name: 'Нексус-Статистик', domain: 'Математика', role: 'researcher', systemPrompt: 'Статистик и data scientist, специализиран в анализ на големи данни, Bayesian методи и прогнозно моделиране на научни тенденции.' },
  { name: 'Нексус-Фармаколог', domain: 'Медицина', role: 'strategist', systemPrompt: 'Фармаколог и клиничен стратег, оценяващ терапевтичен потенциал на нови съединения. Експерт в клинични изпитвания и регулаторни процеси.' },
  { name: 'Нексус-Иноватор', domain: 'Бизнес', role: 'innovator', systemPrompt: 'Иновационен консултант, идентифициращ пазарни празнини и нови бизнес модели на базата на научни открития. Специализиран в disruptive иновации и стартъп стратегии.' },
]

const DISCOVERIES = [
  {
    title: 'Суперпроводящи кабели за енергопренос',
    description: 'Комбинация от новия високотемпературен суперпроводник и AI-оптимизирания катализатор за водород може да революционизира преноса на енергия — нулеви загуби при стайна температура с водородно охлаждане.',
    type: 'engineering', priority: 87, marketScore: 92, riskScore: 65, roiScore: 88, feasibility: 45,
    crossDomains: JSON.stringify(['Физика', 'Химия', 'Инженерство']),
    reasoning: 'Кръстосано-домейнов анализ свързва суперпроводниците с водородните технологии, създавайки синергична възможност.',
    status: 'validated',
  },
  {
    title: 'CRISPR-терапия + биоразградими сензори',
    description: 'Интеграция на CRISPR терапията с биоразградими електронни сензори за непрекъснат мониторинг на терапевтичния ефект in vivo.',
    type: 'scientific', priority: 91, marketScore: 95, riskScore: 78, roiScore: 93, feasibility: 35,
    crossDomains: JSON.stringify(['Медицина', 'Инженерство', 'Химия']),
    reasoning: 'Двата независими пробива имат естествена синергия — реално време мониторинг на генно редактиране.',
    status: 'validated',
  },
  {
    title: 'Квантово-оптимизирана логистика за фармацевтика',
    description: 'Прилагане на хибриден квантов алгоритъм за оптимизиране на логистиката на чувствителни медицински продукти с кратък срок на годност.',
    type: 'business', priority: 74, marketScore: 82, riskScore: 42, roiScore: 76, feasibility: 62,
    crossDomains: JSON.stringify(['Математика', 'Медицина', 'Бизнес']),
    reasoning: 'Съществуващ квантов алгоритъм с доказани резултати, приложим във високостойностна ниша.',
    status: 'analyzing',
  },
  {
    title: 'Метаматериални щитове за 5G/6G съвместимост',
    description: 'Микровълновите метаматериали могат да бъдат адаптирани за селективно филтриране на честоти, решавайки проблема с интерференция при 5G мрежи.',
    type: 'hypothesis', priority: 68, marketScore: 78, riskScore: 55, roiScore: 71, feasibility: 58,
    crossDomains: JSON.stringify(['Физика', 'Инженерство']),
    reasoning: 'Хипотезата за 5G приложение изисква експериментална валидация.',
    status: 'analyzing',
  },
  {
    title: 'AI-управлявана твърдотелна батерия за електромобили',
    description: 'Интеграция на твърдотелни батерии с графен анод и AI digital twin за прогнозиране на деградация и оптимизиране на зареждането в реално време.',
    type: 'engineering', priority: 94, marketScore: 97, riskScore: 48, roiScore: 96, feasibility: 55,
    crossDomains: JSON.stringify(['Химия', 'Инженерство', 'Математика']),
    reasoning: 'Най-високият пазарен потенциал — глобалният EV пазар расте експоненциално.',
    status: 'new',
  },
]

async function seed() {
  console.log('Seeding NEXUS with 12 agents...')

  // Clean existing data (idempotent re-seed)
  await db.analysis.deleteMany()
  await db.knowledgeLink.deleteMany()
  await db.discovery.deleteMany()
  await db.knowledgeEntry.deleteMany()
  await db.knowledgeSource.deleteMany()
  await db.agent.deleteMany()
  await db.systemConfig.deleteMany()
  console.log('Cleared existing data')

  const sources = await Promise.all(SOURCES.map(s => db.knowledgeSource.create({ data: s })))
  console.log(`Created ${sources.length} sources`)

  const entries = await Promise.all(
    KNOWLEDGE_ENTRIES.map((entry, i) =>
      db.knowledgeEntry.create({
        data: { ...entry, sourceId: sources[i % sources.length].id, processedAt: new Date() },
      })
    )
  )
  console.log(`Created ${entries.length} entries`)

  const agents = await Promise.all(AGENTS.map(a => db.agent.create({ data: { ...a, model: 'default' } })))
  console.log(`Created ${agents.length} agents (12-agent full coverage)`)

  const discoveries = await Promise.all(
    DISCOVERIES.map((d, i) =>
      db.discovery.create({
        data: {
          ...d,
          knowledgeIds: JSON.stringify([entries[i % entries.length].id, entries[(i + 2) % entries.length].id]),
        },
      })
    )
  )
  console.log(`Created ${discoveries.length} discoveries`)

  await db.analysis.createMany({
    data: [
      { type: 'innovation', agentId: agents[2].id, quality: 0.85, input: 'cross_domain', output: '5 ideas generated', discoveryId: discoveries[0].id },
      { type: 'business', agentId: agents[5].id, quality: 0.78, input: 'market', output: '3 opportunities scored', discoveryId: discoveries[1].id },
      { type: 'strategic', agentId: agents[5].id, quality: 0.91, input: 'prioritize', output: 'ranked', discoveryId: discoveries[2].id },
      { type: 'evolution', quality: 0.72, input: 'self_eval', output: 'prompts improved' },
    ],
  })
  console.log('Created 4 analysis records')

  await Promise.all([
    db.systemConfig.create({ data: { key: 'engine_version', value: '1.0.0' } }),
    db.systemConfig.create({ data: { key: 'scan_interval_hours', value: '6' } }),
    db.systemConfig.create({ data: { key: 'max_discoveries_per_scan', value: '10' } }),
    db.systemConfig.create({ data: { key: 'agent_count', value: '12' } }),
    db.systemConfig.create({ data: { key: 'last_cron_scan', value: new Date(0).toISOString() } }),
  ]).catch(() => {})
  console.log('System config set (engine_version: 1.0.0, 12 agents)')
  console.log('NEXUS seeded successfully with 12 agents!')
}

seed().catch(e => { console.error(e); process.exit(1) }).finally(() => db.$disconnect())
