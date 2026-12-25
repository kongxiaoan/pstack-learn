<script setup lang="ts">
import { withBase, useData } from 'vitepress'
const { frontmatter } = useData()
import StarKdev from './StarKdev.vue'
</script>

<template>
  <div class="kdev-card" v-if="frontmatter.kdevCard !== false">
    <span class="kdev-tag">站长的开源项目</span>
    <a class="kdev-title" href="https://kongxiaoan.github.io/kdev/" target="_blank" rel="noopener">
      kdev：会一端，就能带着 AI 做完所有移动端
    </a>
    <span class="kdev-desc">Android、iOS、Flutter、React Native 用同一套三层 + MVVM 架构，Agent 先交方案、你点头再写代码。CLI 给你，MCP server 给 Agent。</span>
    <div class="kdev-actions">
      <StarKdev />
      <a class="kdev-more" :href="withBase('/projects/kdev')">详细介绍 →</a>
      <a class="kdev-more" :href="withBase('/projects/')">更多站长项目 →</a>
    </div>
  </div>
</template>

<style scoped>
.kdev-card {
  margin-top: 48px;
  padding: 18px 20px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
}
.kdev-tag { display: block; font-size: 12px; color: var(--vp-c-text-2); margin-bottom: 4px; }
.kdev-title { display: block; font-size: 16px; font-weight: 600; line-height: 1.5; color: var(--vp-c-text-1); text-decoration: none; }
.kdev-title:hover { color: var(--vp-c-brand-1); }
.kdev-desc { display: block; margin-top: 6px; font-size: 14px; line-height: 1.7; color: var(--vp-c-text-2); }
.kdev-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 16px; margin-top: 12px; }
.kdev-more { font-size: 14px; color: var(--vp-c-brand-1); font-weight: 500; text-decoration: none; }
</style>
