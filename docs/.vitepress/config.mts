import { defineConfig, type DefaultTheme } from 'vitepress'
import { withMermaid } from 'vitepress-plugin-mermaid'
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const docsDir = join(dirname(fileURLToPath(import.meta.url)), '..')

function titleOf(file: string): string {
  const text = readFileSync(file, 'utf8')
  const fm = text.match(/^---\n([\s\S]*?)\n---/)
  const t = fm?.[1].match(/^title:\s*(.+)$/m)?.[1]
  if (t) return t.replace(/^['"]|['"]$/g, '')
  return text.match(/^#\s+(.+)$/m)?.[1].replace(/<[^>]+>/g, '').trim() ?? file
}

// 按给定顺序列出目录里的页面；不在顺序表里的按文件名排在后面
function section(dir: string, order: string[] = []): DefaultTheme.SidebarItem[] {
  const abs = join(docsDir, dir)
  if (!existsSync(abs)) return []
  const names = readdirSync(abs)
    .filter((f) => f.endsWith('.md') && f !== 'index.md')
    .map((f) => f.slice(0, -3))
  const rank = (n: string) => (order.includes(n) ? order.indexOf(n) : order.length)
  names.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
  const items = names.map((n) => ({ text: titleOf(join(abs, n + '.md')), link: `/${dir}/${n}` }))
  if (existsSync(join(abs, 'index.md'))) items.unshift({ text: '总览', link: `/${dir}/` })
  return items
}

const playbookOrder = [
  'investigation', 'bug-fix', 'perf-issue', 'hillclimb', 'runtime-forensics', 'trace-forensics',
  'feature', 'refactoring', 'prototype', 'visual-parity', 'authoring-a-skill', 'eval',
  'babysit', 'shipping', 'autonomous-run', 'autopilot-full', 'autopilot-stack',
  'session-pickup', 'pause-safely', 'multi-phase-plan', 'worktree-cleanup', 'opening-a-pr',
]
const principleOrder = [
  'laziness-protocol', 'foundational-thinking', 'redesign-from-first-principles', 'attack-the-premise',
  'subtract-before-you-add', 'minimize-reader-load', 'outcome-oriented-execution', 'experience-first',
  'exhaust-the-design-space', 'build-the-lever',
  'model-the-domain', 'boundary-discipline', 'type-system-discipline', 'make-operations-idempotent',
  'migrate-callers-then-delete-legacy-apis', 'separate-before-serializing-shared-state',
  'prove-it-works', 'fix-root-causes', 'sequence-verifiable-units', 'test-behavior-not-implementation',
  'explain-the-number', 'guard-the-context-window', 'never-block-on-the-human', 'encode-lessons-in-structure',
]
const skillGroups: [string, string[]][] = [
  ['理解代码', ['how', 'why', 'teach', 'recall', 'ketchup', 'ketchup-video', 'blast-radius']],
  ['想清楚再动手', ['in-your-own-words', 'sharpen', 'reframe', 'architect', 'figure-it-out', 'statechart']],
  ['多模型编排', ['arena', 'swarm', 'interrogate']],
  ['写代码与验证', ['tdd', 'benchmark-checklist', 'typescript-best-practices', 'create-verification-skill', 'maintain-verification-skill', 'create-formal-verification-skill', 'maintain-formal-verification-skill']],
  ['文字与清理', ['unslop', 'technical-writing', 'no-comments', 'no-prose', 'bro']],
  ['自我改进', ['correct', 'reflect', 'automate-me', 'show-me-your-work']],
  ['配置与帮助', ['setup-pstack', 'poteto-help', 'make-bot-ui']],
]

function skillSidebar(): DefaultTheme.SidebarItem[] {
  const all = section('skills')
  const byName = new Map(all.map((i) => [i.link!.split('/').pop()!, i]))
  const used = new Set<string>()
  const groups: DefaultTheme.SidebarItem[] = skillGroups.map(([text, names]) => ({
    text,
    collapsed: false,
    items: names.filter((n) => byName.has(n)).map((n) => (used.add(n), byName.get(n)!)),
  }))
  const rest = [...byName.entries()].filter(([n]) => !used.has(n) && n !== '').map(([, i]) => i)
  if (rest.length) groups.push({ text: '其他', items: rest })
  return groups
}

const base = process.env.SITE_BASE ?? '/pstack-learn/'

export default withMermaid(defineConfig({
  lang: 'zh-CN',
  title: '土豆姐的 pstack',
  description: '把 Cursor 的 pstack 插件拆开讲：物理结构、架构设计、入口、剧本、原则和每一个 skill，附中英对照。',
  base,
  cleanUrls: true,
  lastUpdated: false,
  srcExclude: ['upstream/**'],
  ignoreDeadLinks: true,
  head: [['link', { rel: 'icon', type: 'image/png', href: `${base}logo.png` }]],
  markdown: { lineNumbers: false },
  themeConfig: {
    logo: { src: '/logo.png', alt: '土豆姐' },
    nav: [
      { text: '开始', link: '/intro/what' },
      { text: '架构', link: '/structure/architecture' },
      { text: '入口', link: '/entry/poteto-mode' },
      { text: '剧本', link: '/playbooks/' },
      { text: 'skill', link: '/skills/arena' },
      { text: '原则', link: '/principles/' },
      { text: '官方指南', link: '/guide/' },
      { text: '论坛', link: '/forum' },
      { text: '站长项目', link: '/projects/' },
    ],
    sidebar: {
      '/': [
        {
          text: '开始',
          items: [
            { text: 'pstack 是什么', link: '/intro/what' },
            { text: '怎么读这个站', link: '/intro/how-to-read' },
          ],
        },
        {
          text: '结构',
          items: [
            { text: '物理结构：文件都放在哪', link: '/structure/physical' },
            { text: '架构设计：四层与规则传递', link: '/structure/architecture' },
            { text: '一次任务的完整旅程', link: '/structure/lifecycle' },
          ],
        },
        {
          text: '入口',
          items: [
            ...section('entry', ['poteto-mode', 'readme', 'harness-claude-code', 'bugbot-triage']),
          ],
        },
        { text: '子代理', items: section('agents', ['poteto-agent', 'worker', 'comment-sicko']) },
        { text: '剧本', collapsed: true, items: section('playbooks', playbookOrder) },
        { text: '原则', collapsed: true, items: section('principles', principleOrder) },
        { text: '工具 skill', collapsed: true, items: skillSidebar() },
        { text: '官方指南', collapsed: true, items: section('guide') },
        { text: 'benny 自动化', collapsed: true, items: section('benny') },
        {
          text: '站长项目',
          items: [
            { text: '项目列表', link: '/projects/' },
            { text: 'kdev', link: '/projects/kdev' },
            { text: 'saveslot', link: '/projects/saveslot' },
          ],
        },
        {
          text: '收尾',
          items: [{ text: '能带走什么', link: '/takeaways' }],
        },
      ],
    },
    outline: { level: [2, 3], label: '本页目录' },
    docFooter: { prev: '上一页', next: '下一页' },
    darkModeSwitchLabel: '外观',
    lightModeSwitchTitle: '切到浅色',
    darkModeSwitchTitle: '切到深色',
    sidebarMenuLabel: '目录',
    returnToTopLabel: '回到顶部',
    search: {
      provider: 'local',
      options: {
        translations: {
          button: { buttonText: '搜索', buttonAriaLabel: '搜索' },
          modal: {
            noResultsText: '没有找到',
            resetButtonTitle: '清除',
            footer: { selectText: '选择', navigateText: '切换', closeText: '关闭' },
          },
        },
      },
    },
    socialLinks: [{ icon: 'github', link: 'https://github.com/cursor/plugins/tree/main/pstack' }],
    footer: {
      message: '非官方学习笔记。内容译自 cursor/plugins 仓库的 pstack（MIT 许可，作者 Lauren Tan），快照 559923e，2026-12-22。',
      copyright: '站长的开源项目：<a href="https://github.com/kongxiaoan/kdev" target="_blank">kdev</a>，带着 AI 做完所有移动端 · 也推荐 <a href="https://github.com/fluxvita/saveslot" target="_blank">saveslot</a>，各个 AI 共用的开源数据库',
    },
  },
}))
