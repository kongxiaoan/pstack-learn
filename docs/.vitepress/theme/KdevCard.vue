<template>
  <a class="kdev-card" href="https://kongxiaoan.github.io/kdev/" target="_blank" rel="noopener">
    <span class="kdev-tag">站长的开源项目</span>
    <strong>kdev：会一端，就能带着 AI 做完所有移动端</strong>
    <span class="kdev-desc">Android、iOS、Flutter、React Native 用同一套三层 + MVVM 架构，Agent 先交方案、你点头再写代码。CLI 给你，MCP server 给 Agent。</span>
    <span class="kdev-more">去看看 →</span>
  </a>
</template>

<style scoped>
.kdev-card {
  display: block;
  margin-top: 48px;
  padding: 18px 20px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-1);
  text-decoration: none;
  transition: border-color 0.2s;
}
.kdev-card:hover { border-color: var(--vp-c-brand-1); }
.kdev-tag { display: block; font-size: 12px; color: var(--vp-c-text-2); margin-bottom: 4px; }
.kdev-card strong { display: block; font-size: 16px; line-height: 1.5; }
.kdev-desc { display: block; margin-top: 6px; font-size: 14px; line-height: 1.7; color: var(--vp-c-text-2); }
.kdev-more { display: block; margin-top: 8px; font-size: 14px; color: var(--vp-c-brand-1); font-weight: 500; }
</style>
