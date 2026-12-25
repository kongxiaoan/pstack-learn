<script setup lang="ts">
import { ref, onMounted } from 'vue'

const props = withDefaults(defineProps<{ compact?: boolean; repo?: string; name?: string }>(), {
  repo: 'kongxiaoan/kdev',
  name: 'kdev',
})

const stars = ref<number | null>(null)
const KEY = `stars:${props.repo}`

onMounted(async () => {
  try {
    const cached = JSON.parse(sessionStorage.getItem(KEY) ?? 'null')
    if (cached && Date.now() - cached.at < 10 * 60 * 1000) {
      stars.value = cached.n
      return
    }
  } catch {}
  try {
    const res = await fetch(`https://api.github.com/repos/${props.repo}`)
    if (!res.ok) return
    const n = (await res.json()).stargazers_count
    if (typeof n !== 'number') return
    stars.value = n
    try { sessionStorage.setItem(KEY, JSON.stringify({ n, at: Date.now() })) } catch {}
  } catch {}
})
</script>

<template>
  <a
    class="star-kdev"
    :class="{ compact }"
    :href="`https://github.com/${repo}`"
    target="_blank"
    rel="noopener"
    :title="`去 GitHub 给 ${name} 点个 Star`"
  >
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path fill="currentColor" d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.751.751 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z"/>
    </svg>
    <span class="label">{{ compact ? `点赞 ${name}` : `给 ${name} 点个赞` }}</span>
    <span v-if="stars !== null" class="count">{{ stars }}</span>
  </a>
</template>

<style scoped>
.star-kdev {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 12px;
  border: 1px solid var(--vp-c-brand-1);
  border-radius: 16px;
  color: var(--vp-c-brand-1);
  font-size: 14px;
  font-weight: 500;
  line-height: 1;
  text-decoration: none;
  white-space: nowrap;
  transition: background-color 0.2s, color 0.2s;
}
.star-kdev:hover { background: var(--vp-c-brand-1); color: var(--vp-c-white); }
.star-kdev.compact { height: 28px; padding: 0 10px; font-size: 13px; }
.count {
  padding-left: 6px;
  border-left: 1px solid currentColor;
  font-variant-numeric: tabular-nums;
}
</style>
