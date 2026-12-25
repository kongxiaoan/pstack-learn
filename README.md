# 土豆姐的 pstack

把 [cursor/plugins](https://github.com/cursor/plugins/tree/main/pstack) 仓库里的 pstack 插件拆开讲：物理结构、架构设计、入口 `poteto-mode`、22 个剧本、24 条原则、35 个工具 skill、官方指南和 benny 自动化。每页包括中文导读、完整中文译文和英文原文。

## 本地运行

```bash
npm install
npm run dev      # 本地预览
npm run build    # 构建到 docs/.vitepress/dist
```

## 部署

`.github/workflows/deploy.yml` 会在推送到 `main` 时构建并部署到 GitHub Pages。需要先在仓库 Settings → Pages 里把 Source 设为 GitHub Actions。站点默认部署在 `/pstack-learn/` 路径下，换仓库名时设置环境变量 `SITE_BASE`。

## 目录

- `docs/`：站点源文件
- `docs/upstream/`：pstack 原文快照（cursor/plugins 提交 `559923e`，2026-12-22），页面里的英文原文从这里嵌入
- `BRIEF.md`：写作与翻译守则、术语表

## 许可

pstack 原文版权归原作者（Lauren Tan），以 MIT 许可发布，见 `docs/upstream/LICENSE`。本站的英文原文部分按原样转载，中文讲解与译文为个人学习笔记。
