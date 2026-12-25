<script setup lang="ts">
import { withBase } from 'vitepress'
import { projects } from './projects'
import StarKdev from './StarKdev.vue'
</script>

<template>
  <div class="project-list">
    <div v-for="p in projects" :key="p.slug" class="project-card">
      <a class="project-main" :href="withBase(`/projects/${p.slug}`)">
        <span class="project-name">{{ p.name }}</span>
        <span class="project-tagline">{{ p.tagline }}</span>
        <span class="project-summary">{{ p.summary }}</span>
        <span class="project-tags">
          <span v-for="t in p.tags" :key="t" class="project-tag">{{ t }}</span>
        </span>
      </a>
      <div class="project-actions">
        <StarKdev compact :repo="p.repo" :name="p.name" />
        <a class="project-link" :href="withBase(`/projects/${p.slug}`)">详细介绍 →</a>
      </div>
    </div>
  </div>
</template>

<style scoped>
.project-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px; margin: 24px 0; }
.project-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 20px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
  transition: border-color 0.2s;
}
.project-card:hover { border-color: var(--vp-c-brand-1); }
.project-main { display: block; color: inherit; text-decoration: none !important; }
.project-name { display: block; font-size: 20px; font-weight: 700; color: var(--vp-c-text-1); }
.project-tagline { display: block; margin-top: 4px; font-size: 15px; font-weight: 500; line-height: 1.6; color: var(--vp-c-brand-1); }
.project-summary { display: block; margin-top: 8px; font-size: 14px; line-height: 1.75; color: var(--vp-c-text-2); }
.project-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
.project-tag { padding: 2px 8px; border-radius: 10px; font-size: 12px; background: var(--vp-c-brand-soft); color: var(--vp-c-brand-1); }
.project-actions { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 16px; }
.project-link { font-size: 14px; font-weight: 500; color: var(--vp-c-brand-1); text-decoration: none !important; }
</style>
