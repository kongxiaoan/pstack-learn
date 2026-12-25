export type Project = {
  slug: string
  name: string
  tagline: string
  summary: string
  repo: string
  site: string
  tags: string[]
}

export const projects: Project[] = [
  {
    slug: 'kdev',
    name: 'kdev',
    tagline: '会一端，就能带着 AI 做完所有移动端',
    summary: 'Android、iOS、Flutter、React Native 用同一套三层 + MVVM 架构。Agent 先交方案、你点头再写代码，换到哪一端都看得懂、找得到。',
    repo: 'kongxiaoan/kdev',
    site: 'https://kongxiaoan.github.io/kdev/',
    tags: ['移动端', 'CLI', 'MCP server'],
  },
  {
    slug: 'saveslot',
    name: 'saveslot',
    tagline: '各个 AI 共用的开源数据库，像 Git 一样留历史、能撤销',
    summary: '聊着天就能管客户、跟订单、记开支。所有 Agent 读写同一个库，每个值都有时间线和原话出处，冲突改动先停下来等你确认。',
    repo: 'fluxvita/saveslot',
    site: 'https://saveslot.ai',
    tags: ['数据库', 'Agent 共享', 'MCP server'],
  },
]
