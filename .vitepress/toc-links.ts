/**
 * 把《篇目与作者一览》表格第一列的篇号变成指向该篇的链接。
 * 只改渲染结果，不改 zh/00-toc.md，正文仍是唯一真相。
 */
export function tocLinks(md: any) {
  md.core.ruler.push('federalist_toc_links', (state: any) => {
    const rel: string = state.env?.relativePath ?? ''
    const isToc =
      rel.endsWith('00-toc.md') || String(state.src).startsWith('# 篇目与作者一览')
    if (!isToc) return

    const tokens = state.tokens
    for (let i = 0; i < tokens.length; i++) {
      if (tokens[i].type !== 'tr_open') continue

      // 找到本行第一个单元格
      let j = i + 1
      while (
        j < tokens.length &&
        tokens[j].type !== 'td_open' &&
        tokens[j].type !== 'th_open'
      ) {
        j++
      }
      const cell = tokens[j + 1]
      if (!cell || cell.type !== 'inline') continue

      const text = String(cell.content).trim()
      if (!/^\d{1,2}$/.test(text)) continue

      const open = new state.Token('link_open', 'a', 1)
      open.attrSet('href', `papers/${text.padStart(2, '0')}`)
      const label = new state.Token('text', '', 0)
      label.content = text
      const close = new state.Token('link_close', 'a', -1)
      cell.children = [open, label, close]
    }
  })
}
