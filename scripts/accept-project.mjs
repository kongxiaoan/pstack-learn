// 由 accept-project workflow 调用：把一个打了“收录”标签的投递 Issue 写进 community.json。
// Issue 正文是不可信输入：只按表单标题取值，逐项校验和截断，不拼进任何命令。
import { readFileSync, writeFileSync } from 'node:fs'

const DATA = 'docs/.vitepress/theme/community.json'
const issue = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8')).issue

function field(label) {
  const esc = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const re = new RegExp(`(?:^|\\n)### ${esc}[ \\t]*\\n([\\s\\S]*?)(?=\\n### |$)`)
  const v = issue.body?.match(re)?.[1]?.trim() ?? ''
  return v === '_No response_' ? '' : v
}
const clip = (s, n) => s.replace(/\s+/g, ' ').trim().slice(0, n)

const name = clip(field('项目名称'), 40)
const repoUrl = field('GitHub 仓库地址')
const m = repoUrl.match(/^https:\/\/github\.com\/([A-Za-z0-9-]{1,39})\/([A-Za-z0-9._-]{1,100}?)(?:\.git)?\/?$/)
const site = field('官网或文档地址（可选）')
const errors = []
if (!name) errors.push('缺少项目名称')
if (!m) errors.push('仓库地址必须是 https://github.com/owner/repo 格式')
if (site && !/^https:\/\/[^\s"'<>]+$/.test(site)) errors.push('官网地址必须以 https:// 开头')
if (errors.length) {
  writeFileSync('accept-result.txt', `没能自动收录：${errors.join('；')}。请修改投递内容后重新打标签。`)
  process.exit(1)
}

const repo = `${m[1]}/${m[2]}`
const entry = {
  slug: repo.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
  name,
  tagline: clip(field('一句话介绍'), 60),
  summary: clip(field('简介'), 200),
  repo,
  site: site ? site.slice(0, 200) : `https://github.com/${repo}`,
  tags: field('标签（可选）').split(/[,，]/).map((t) => clip(t, 16)).filter(Boolean).slice(0, 3),
  issue: issue.number,
  submitter: issue.user.login,
}

const list = JSON.parse(readFileSync(DATA, 'utf8'))
const i = list.findIndex((p) => p.repo.toLowerCase() === repo.toLowerCase())
if (i >= 0) list[i] = entry
else list.push(entry)
writeFileSync(DATA, JSON.stringify(list, null, 2) + '\n')
writeFileSync('accept-result.txt', `已收录 ${name}，部署完成后会出现在 https://kongxiaoan.github.io/pstack-learn/projects/#community ，卡片上的“详细介绍”会链接到项目的 README。感谢投递。`)
