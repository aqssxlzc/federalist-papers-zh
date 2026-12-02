/**
 * 每篇正文末尾附一段引用信息，方便读者与生成式引擎引用。
 * 只影响渲染结果，不改 zh/*.md。
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const SITE = 'https://aqssxlzc.github.io/federalist-papers-zh'

interface Paper {
  no: number
  title_zh: string
  date: string
  author: string
}

const papers: Paper[] = JSON.parse(
  readFileSync(resolve(ROOT, 'notes/index.json'), 'utf8')
)

const AUTHORS: Record<string, string> = {
  汉密尔顿: '亚历山大·汉密尔顿',
  麦迪逊: '詹姆斯·麦迪逊',
  杰伊: '约翰·杰伊'
}

const MONTHS: Record<string, string> = {
  January: '1 月',
  February: '2 月',
  March: '3 月',
  April: '4 月',
  May: '5 月',
  June: '6 月',
  July: '7 月',
  August: '8 月',
  September: '9 月',
  October: '10 月',
  November: '11 月',
  December: '12 月'
}

function authorOf(value: string) {
  for (const key of Object.keys(AUTHORS)) {
    if (value.startsWith(key)) return AUTHORS[key]
  }
  return '普布利乌斯'
}

function cnDate(value: string) {
  const m = value.match(/([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})/)
  if (!m) return value
  const month = MONTHS[m[1]] ?? ''
  return `${m[3]} 年 ${month} ${Number(m[2])} 日`
}

export function citationBlock(md: any) {
  md.core.ruler.push('federalist_citation', (state: any) => {
    const rel: string = state.env?.relativePath ?? ''
    const m = rel.match(/^(?:zh|papers)\/(\d{2})\.md$/)
    if (!m) return

    const p = papers.find((x) => x.no === Number(m[1]))
    if (!p) return

    const url = `${SITE}/papers/${m[1]}.html`
    const html = `<div class="citation-block">
<p><strong>引用本篇</strong>：${authorOf(p.author)}，〈${p.title_zh}〉，《联邦党人文集》第 ${p.no} 篇，${cnDate(p.date)}。中译：aqssxlzc，CC BY 4.0。</p>
<p>永久链接：<a href="${url}">${url}</a></p>
</div>
`

    const token = new state.Token('html_block', '', 0)
    token.content = html
    state.tokens.push(token)
  })
}
