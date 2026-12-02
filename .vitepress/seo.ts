/**
 * SEO 与 GEO：
 * - 每页 description、canonical、Open Graph、JSON-LD
 * - 构建结束生成 sitemap.xml、llms.txt、feed.xml
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const SITE = 'https://aqssxlzc.github.io/federalist-papers-zh'
const SITE_NAME = '联邦党人文集'
const BOOK_DESC =
  '《联邦党人文集》八十五篇中文全译本，每篇含背景导读、作者倾向与观点、译文与注释。'

interface Paper {
  no: number
  title_zh: string
  title_en: string
  date: string
  paper: string
  author: string
  file: string
}

const papers: Paper[] = JSON.parse(
  readFileSync(resolve(ROOT, 'notes/index.json'), 'utf8')
)

const AUTHORS: Record<string, { name: string; en: string }> = {
  汉密尔顿: { name: '亚历山大·汉密尔顿', en: 'Alexander Hamilton' },
  麦迪逊: { name: '詹姆斯·麦迪逊', en: 'James Madison' },
  杰伊: { name: '约翰·杰伊', en: 'John Jay' }
}

const MONTHS: Record<string, string> = {
  January: '01',
  February: '02',
  March: '03',
  April: '04',
  May: '05',
  June: '06',
  July: '07',
  August: '08',
  September: '09',
  October: '10',
  November: '11',
  December: '12'
}

function authorOf(value: string) {
  if (value.startsWith('汉密尔顿')) return AUTHORS['汉密尔顿']
  if (value.startsWith('麦迪逊')) return AUTHORS['麦迪逊']
  if (value.startsWith('杰伊')) return AUTHORS['杰伊']
  return null
}

function isoDate(value: string) {
  const m = value.match(/([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})/)
  if (!m) return undefined
  return `${m[3]}-${MONTHS[m[1]] ?? '01'}-${m[2].padStart(2, '0')}`
}

function plain(text: string) {
  return text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`>#|]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

const descCache = new Map<string, string>()

function readSource(rel: string) {
  try {
    return readFileSync(resolve(ROOT, rel), 'utf8').replace(/\r\n/g, '\n')
  } catch {
    return ''
  }
}

function paperDescription(p: Paper) {
  if (descCache.has(p.file)) return descCache.get(p.file)!
  const src = readSource(resolve('zh', p.file))
  const m = src.match(/##\s*背景导读\s*\n+([\s\S]*?)\n\n/)
  const text = m ? plain(m[1]) : `${p.title_zh}，《联邦党人文集》第${p.no}篇。`
  const desc = text.slice(0, 150)
  descCache.set(p.file, desc)
  return desc
}

function docDescription(rel: string, fallback: string) {
  if (descCache.has(rel)) return descCache.get(rel)!
  const src = readSource(rel)
  const body = src.replace(/^---[\s\S]*?---/, '').replace(/^#\s+.*$/m, '').trim()
  const para = body.split(/\n\s*\n/).find((x) => !x.startsWith('#') && !x.startsWith('|'))
  const desc = plain(para ?? fallback).slice(0, 150)
  descCache.set(rel, desc)
  return desc
}

interface PageInfo {
  kind: 'home' | 'paper' | 'doc'
  rel: string
  url: string
  route: string
  title: string
  description: string
  paper?: Paper
}

const DOC_ROUTES: Record<string, { route: string; title: string; desc?: string }> = {
  'zh/00-front.md': {
    route: '/preface.html',
    title: '译者前言',
    desc: '译者说明《联邦党人文集》的性质、翻译底本与体例，以及八十五篇的论证结构。'
  },
  'zh/00-intro.md': {
    route: '/intro.html',
    title: '导论：共和国能否靠深思熟虑建立',
    desc: '从邦联困境、安纳波利斯会议、费城制宪会议到批准之争，交代《联邦党人文集》的写作背景与论证次序。'
  },
  'zh/00-toc.md': {
    route: '/toc.html',
    title: '篇目与作者一览',
    desc: '《联邦党人文集》八十五篇的标题、作者与首次发表日期一览，可按篇号直达各篇。'
  },
  'glossary.md': {
    route: '/glossary.html',
    title: '统一译名表',
    desc: '《联邦党人文集》中文全译本的统一译名表：核心政治概念、政府机构、人名地名的固定译法。'
  },
  'notes/authors.md': {
    route: '/appendix/authors.html',
    title: '三位作者：生平、分工与思想倾向',
    desc: '汉密尔顿、麦迪逊、杰伊三人的生平，各自执笔的篇目，以及他们在制宪与批准之争中的立场。'
  },
  'notes/context.md': {
    route: '/appendix/context.html',
    title: '批准宪法之争大事年表',
    desc: '1783—1790 年批准宪法之争大事年表：从《邦联条例》生效、费城制宪会议到各州批准与权利法案。'
  },
  'notes/textual.md': {
    route: '/appendix/textual.html',
    title: '底本与校勘',
    desc: '译本所据的 Project Gutenberg 底本、篇号编次处理与文字校勘说明。'
  }
}

/** rewrites 之后 relativePath 会变成路由路径，统一还原成源文件路径 */
function normalizeRel(rel: string) {
  const paper = rel.match(/^papers\/(\d{2})\.md$/)
  if (paper) return `zh/${paper[1]}.md`
  if (rel === 'preface.md') return 'zh/00-front.md'
  if (rel === 'intro.md') return 'zh/00-intro.md'
  if (rel === 'toc.md') return 'zh/00-toc.md'
  const appendix = rel.match(/^appendix\/(.+)\.md$/)
  if (appendix) return `notes/${appendix[1]}.md`
  return rel
}

export function pageInfo(rawRel: string): PageInfo | null {
  const rel = normalizeRel(rawRel)
  if (rel === 'index.md') {
    return {
      kind: 'home',
      rel,
      route: '/',
      url: `${SITE}/`,
      title: `${SITE_NAME} — 八十五篇全译本`,
      description: BOOK_DESC
    }
  }

  const paperMatch = rel.match(/^zh\/(\d{2})\.md$/)
  if (paperMatch) {
    const p = papers.find((x) => x.no === Number(paperMatch[1]))
    if (p) {
      const n = String(p.no).padStart(2, '0')
      const title = `第${p.no}篇　${p.title_zh}`
      return {
        kind: 'paper',
        rel,
        route: `/papers/${n}.html`,
        url: `${SITE}/papers/${n}.html`,
        title: `${title} | ${SITE_NAME}`,
        description: paperDescription(p),
        paper: p
      }
    }
  }

  const doc = DOC_ROUTES[rel]
  if (doc) {
    return {
      kind: 'doc',
      rel,
      route: doc.route,
      url: SITE + doc.route,
      title: `${doc.title} | ${SITE_NAME}`,
      description: doc.desc ?? docDescription(rel, BOOK_DESC)
    }
  }

  return null
}

/* ---------------------------------------------------------------------------
   head
   --------------------------------------------------------------------------- */

export function transformHead(ctx: any) {
  const info = pageInfo(ctx.pageData.relativePath)
  if (!info) return []

  const head: any[] = [
    ['meta', { name: 'description', content: info.description }],
    ['link', { rel: 'canonical', href: info.url }],
    ['meta', { property: 'og:site_name', content: SITE_NAME }],
    ['meta', { property: 'og:locale', content: 'zh_CN' }],
    ['meta', { property: 'og:type', content: info.kind === 'paper' ? 'article' : 'website' }],
    ['meta', { property: 'og:title', content: info.title }],
    ['meta', { property: 'og:description', content: info.description }],
    ['meta', { property: 'og:url', content: info.url }],
    ['meta', { property: 'og:image', content: `${SITE}/og.png` }],
    ['meta', { property: 'og:image:width', content: '1200' }],
    ['meta', { property: 'og:image:height', content: '630' }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    ['meta', { name: 'twitter:title', content: info.title }],
    ['meta', { name: 'twitter:description', content: info.description }],
    ['meta', { name: 'twitter:image', content: `${SITE}/og.png` }]
  ]

  let ld: any

  if (info.kind === 'home') {
    ld = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebSite',
          name: SITE_NAME,
          alternateName: 'The Federalist Papers',
          url: `${SITE}/`,
          inLanguage: 'zh-CN',
          description: BOOK_DESC
        },
        {
          '@type': 'Book',
          name: SITE_NAME,
          alternateName: 'The Federalist Papers',
          author: [
            { '@type': 'Person', name: '亚历山大·汉密尔顿', alternateName: 'Alexander Hamilton' },
            { '@type': 'Person', name: '詹姆斯·麦迪逊', alternateName: 'James Madison' },
            { '@type': 'Person', name: '约翰·杰伊', alternateName: 'John Jay' }
          ],
          translator: { '@type': 'Person', name: 'aqssxlzc' },
          inLanguage: 'zh-CN',
          datePublished: '1788',
          description: BOOK_DESC,
          image: `${SITE}/og.png`,
          url: `${SITE}/`,
          license: 'https://creativecommons.org/licenses/by/4.0/'
        }
      ]
    }
  } else if (info.kind === 'paper' && info.paper) {
    const p = info.paper
    const author = authorOf(p.author)
    const published = isoDate(p.date)
    ld = {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: `第${p.no}篇　${p.title_zh}`,
      alternativeHeadline: p.title_en,
      description: info.description,
      inLanguage: 'zh-CN',
      author: author
        ? { '@type': 'Person', name: author.name, alternateName: author.en }
        : { '@type': 'Person', name: 'Publius' },
      datePublished: published,
      isPartOf: {
        '@type': 'Book',
        name: SITE_NAME,
        alternateName: 'The Federalist Papers',
        url: `${SITE}/`
      },
      url: info.url,
      mainEntityOfPage: { '@type': 'WebPage', '@id': info.url },
      license: 'https://creativecommons.org/licenses/by/4.0/'
    }
    if (author) head.push(['meta', { property: 'article:author', content: author.name }])
    if (published) head.push(['meta', { property: 'article:published_time', content: published }])
  } else {
    ld = {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: info.title,
      description: info.description,
      url: info.url,
      inLanguage: 'zh-CN',
      isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: `${SITE}/` }
    }
  }

  head.push(['script', { type: 'application/ld+json' }, JSON.stringify(ld)])
  return head
}

/* ---------------------------------------------------------------------------
   buildEnd：sitemap / llms.txt / feed.xml
   --------------------------------------------------------------------------- */

function allPages(): { url: string; title: string; description: string; priority: string }[] {
  const list: { url: string; title: string; description: string; priority: string }[] = [
    { url: `${SITE}/`, title: SITE_NAME, description: BOOK_DESC, priority: '1.0' }
  ]
  for (const [rel, doc] of Object.entries(DOC_ROUTES)) {
    list.push({
      url: SITE + doc.route,
      title: doc.title,
      description: doc.desc ?? docDescription(rel, BOOK_DESC),
      priority: rel.includes('appendix') || rel === 'glossary.md' ? '0.6' : '0.8'
    })
  }
  for (const p of papers) {
    const n = String(p.no).padStart(2, '0')
    list.push({
      url: `${SITE}/papers/${n}.html`,
      title: `第${p.no}篇　${p.title_zh}`,
      description: paperDescription(p),
      priority: '0.7'
    })
  }
  return list
}

export function buildEnd(siteConfig: any) {
  const outDir: string = siteConfig.outDir
  const today = new Date().toISOString().slice(0, 10)
  const pages = allPages()

  // sitemap.xml
  const urls = pages
    .map(
      (p) =>
        `  <url>\n    <loc>${p.url}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>${p.priority}</priority>\n  </url>`
    )
    .join('\n')
  writeFileSync(
    resolve(outDir, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    'utf8'
  )

  // llms.txt
  const line = (p: { url: string; title: string; description: string }) =>
    `- [${p.title}](${p.url}): ${p.description}`
  const docs = pages.filter((p) => !p.url.includes('/papers/') && p.url !== `${SITE}/`)
  const paperEntries = papers.map((p) => {
    const n = String(p.no).padStart(2, '0')
    const author = authorOf(p.author)
    return `- [第${p.no}篇　${p.title_zh}](${SITE}/papers/${n}.html): ${author?.name ?? '普布利乌斯'}，${isoDate(p.date) ?? p.date}。${paperDescription(p)}`
  })
  const llms = [
    `# ${SITE_NAME}（The Federalist Papers）中文全译本`,
    '',
    `> ${BOOK_DESC}英文底本为 Project Gutenberg eBook #18（公有领域）；中文译文、导读与注释由 aqssxlzc 翻译，采用 CC BY 4.0 许可。`,
    '',
    '## 导读与附录',
    '',
    ...docs.map(line),
    '',
    '## 正文（八十五篇）',
    '',
    ...paperEntries,
    ''
  ].join('\n')
  writeFileSync(resolve(outDir, 'llms.txt'), llms, 'utf8')

  // feed.xml (RSS 2.0)
  const items = papers
    .map((p) => {
      const n = String(p.no).padStart(2, '0')
      const author = authorOf(p.author)
      const date = isoDate(p.date) ?? today
      return [
        '    <item>',
        `      <title>第${p.no}篇　${p.title_zh}</title>`,
        `      <link>${SITE}/papers/${n}.html</link>`,
        `      <guid isPermaLink="true">${SITE}/papers/${n}.html</guid>`,
        `      <pubDate>${new Date(`${date}T00:00:00Z`).toUTCString()}</pubDate>`,
        `      <author>${author?.en ?? 'Publius'}</author>`,
        `      <description>${escapeXml(paperDescription(p))}</description>`,
        '    </item>'
      ].join('\n')
    })
    .join('\n')
  writeFileSync(
    resolve(outDir, 'feed.xml'),
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<rss version="2.0">',
      '  <channel>',
      `    <title>${SITE_NAME}</title>`,
      `    <link>${SITE}/</link>`,
      `    <description>${escapeXml(BOOK_DESC)}</description>`,
      '    <language>zh-cn</language>',
      `    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>`,
      items,
      '  </channel>',
      '</rss>',
      ''
    ].join('\n'),
    'utf8'
  )
}

function escapeXml(text: string) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}
