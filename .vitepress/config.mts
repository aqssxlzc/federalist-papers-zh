import { defineConfig } from 'vitepress'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import footnote from 'markdown-it-footnote'
import { tocLinks } from './toc-links'
import { citationBlock } from './citation'
import { transformHead, buildEnd } from './seo'

interface Paper {
  no: number
  title_zh: string
  title_en: string
  author: string
}

const papers: Paper[] = JSON.parse(
  readFileSync(fileURLToPath(new URL('../notes/index.json', import.meta.url)), 'utf8')
)

// 按论证结构分卷，篇号闭区间
const volumes = [
  { title: '开篇', from: 1, to: 5 },
  { title: '联邦的效用', from: 6, to: 14 },
  { title: '邦联的不足', from: 15, to: 22 },
  { title: '联邦政府的权力', from: 23, to: 36 },
  { title: '共和原则与联邦制', from: 37, to: 46 },
  { title: '众议院', from: 47, to: 58 },
  { title: '参议院', from: 59, to: 66 },
  { title: '总统与行政', from: 67, to: 77 },
  { title: '司法', from: 78, to: 83 },
  { title: '权利与结论', from: 84, to: 85 }
]

const paperSidebar = volumes.map((v) => ({
  text: v.title,
  collapsed: true,
  items: papers
    .filter((p) => p.no >= v.from && p.no <= v.to)
    .map((p) => ({
      text: `${p.no}　${p.title_zh}`,
      link: `/papers/${String(p.no).padStart(2, '0')}`
    }))
}))

// Cloudflare Web Analytics 站点令牌。留空则不注入统计脚本。
const CF_BEACON_TOKEN = 'e417fdb085e04e60b6a26fd43385a74c'

const analyticsHead = CF_BEACON_TOKEN
  ? [
      [
        'script',
        {
          type: 'module',
          src: 'https://static.cloudflareinsights.com/beacon.min.js',
          'data-cf-beacon': JSON.stringify({ token: CF_BEACON_TOKEN })
        }
      ]
    ]
  : []

const readerSidebar = [
  {
    text: '导读',
    items: [
      { text: '译者前言', link: '/preface' },
      { text: '导论', link: '/intro' },
      { text: '篇目与作者一览', link: '/toc' }
    ]
  },
  {
    text: '附录',
    items: [
      { text: '三位作者', link: '/appendix/authors' },
      { text: '批准之争大事年表', link: '/appendix/context' },
      { text: '底本与校勘', link: '/appendix/textual' },
      { text: '统一译名表', link: '/glossary' }
    ]
  }
]

export default defineConfig({
  base: '/federalist-papers-zh/',
  lang: 'zh-CN',
  title: '联邦党人文集',
  description: '八十五篇全译本，每篇含背景导读、作者倾向与观点、译文与注释',

  srcExclude: ['README.md', 'BRIEF.md', 'RELEASE_NOTES.md', 'src/**'],

  rewrites: {
    'zh/00-front.md': 'preface.md',
    'zh/00-intro.md': 'intro.md',
    'zh/00-toc.md': 'toc.md',
    'zh/:p.md': 'papers/:p.md',
    'notes/:p.md': 'appendix/:p.md'
  },

  appearance: false,

  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/federalist-papers-zh/favicon.svg' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.loli.net', crossorigin: '' }],
    ['meta', { name: 'theme-color', content: '#1f3a5f' }],
    ['meta', { name: 'google-site-verification', content: 'Eqbsnrgg9su66YmZ6aWGryqFTiU7GO28CKgUsqljubU' }],
    ['link', { rel: 'alternate', type: 'application/rss+xml', title: '联邦党人文集', href: '/federalist-papers-zh/feed.xml' }],
    ...analyticsHead
  ],

  transformHead,
  buildEnd,

  markdown: {
    config: (md) => {
      md.use(footnote)
      md.use(tocLinks)
      md.use(citationBlock)
    }
  },

  themeConfig: {
    nav: [
      { text: '前言', link: '/preface' },
      { text: '导论', link: '/intro' },
      { text: '正文', link: '/papers/01' },
      { text: '篇目', link: '/toc' },
      { text: '附录', link: '/appendix/authors' }
    ],

    sidebar: {
      '/papers/': paperSidebar,
      '/': readerSidebar
    },

    search: {
      provider: 'local',
      options: {
        translations: {
          button: {
            buttonText: '搜索',
            buttonAriaLabel: '搜索'
          },
          modal: {
            displayDetails: '显示详情',
            resetButtonTitle: '清除查询',
            backButtonTitle: '返回',
            noResultsText: '没有找到结果',
            footer: {
              selectText: '选择',
              navigateText: '切换',
              closeText: '关闭'
            }
          }
        }
      }
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/aqssxlzc/federalist-papers-zh' }
    ],

    editLink: {
      pattern: 'https://github.com/aqssxlzc/federalist-papers-zh/blob/master/:path',
      text: '在 GitHub 上修改此页'
    },

    outline: {
      level: [2, 3],
      label: '本页'
    },

    docFooter: {
      prev: '上一篇',
      next: '下一篇'
    },

    lastUpdated: {
      text: '最后更新',
      formatOptions: { dateStyle: 'short' }
    },

    footer: {
      message: '英文底本为公有领域（Project Gutenberg #18）；中文译文、导读与注释采用 CC BY 4.0 许可',
      copyright: '《联邦党人文集》中文全译本 · 译者 aqssxlzc'
    }
  }
})
