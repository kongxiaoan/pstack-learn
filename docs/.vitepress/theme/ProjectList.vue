<script setup lang="ts">
import { withBase } from 'vitepress'
import { computed } from 'vue'
import { projects } from './projects'
import community from './community.json'
import StarKdev from './StarKdev.vue'

const props = defineProps<{ source?: 'own' | 'community' }>()
const isCommunity = computed(() => props.source === 'community')
const items = computed(() => (isCommunity.value ? (community as typeof projects) : projects))
const readme = (repo: string) => `https://github.com/${repo}#readme`
const detail = (p: { slug: string; repo: string }) => (isCommunity.value ? readme(p.repo) : withBase(`/projects/${p.slug}`))
const hasSite = (p: { repo: string; site: string }) => !p.site.startsWith(`https://github.com/${p.repo}`)
</script>

<template>
  <div class="project-list">
    <div v-for="p in items" :key="p.slug" class="project-card">
      <a class="project-main" :href="detail(p)" :target="isCommunity ? '_blank' : undefined" :rel="isCommunity ? 'noopener nofollow' : undefined">
        <span class="project-name">{{ p.name }}</span>
        <span class="project-tagline">{{ p.tagline }}</span>
        <span class="project-summary">{{ p.summary }}</span>
        <span class="project-tags">
          <span v-for="t in p.tags" :key="t" class="project-tag">{{ t }}</span>
        </span>
      </a>
      <div class="project-actions">
        <StarKdev compact :repo="p.repo" :name="p.name" />
        <a v-if="!isCommunity" class="project-link" :href="detail(p)">详细介绍 →</a>
        <span v-else class="project-links">
          <a v-if="hasSite(p)" class="project-link" :href="p.site" target="_blank" rel="noopener nofollow">官网</a>
          <a class="project-link" :href="detail(p)" target="_blank" rel="noopener nofollow">详细介绍 →</a>
        </span>
      </div>
    </div>
  </div>
  <p v-if="isCommunity && !items.length" class="project-empty">还没有收录的项目，欢迎成为第一个。</p>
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
.project-empty { color: var(--vp-c-text-2); font-size: 14px; }
.project-links { display: flex; gap: 14px; }
</style>
