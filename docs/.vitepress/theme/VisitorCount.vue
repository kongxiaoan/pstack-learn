<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vitepress'

// Vercount：POST 记一次访问并返回最新数字，GET 只读不计数
const API = 'https://events.vercount.one/api/v2/log'
const REFRESH_MS = 30_000
const UV_COOKIE = 'pstack_learn_uv'

type Counts = { site_uv: number; site_pv: number; page_pv: number }
const counts = ref<Counts | null>(null)
const route = useRoute()
let timer: ReturnType<typeof setInterval> | undefined

function pick(json: any): Counts | null {
  const d = json?.data
  if (!d) return null
  return { site_uv: Number(d.site_uv) || 0, site_pv: Number(d.site_pv) || 0, page_pv: Number(d.page_pv) || 0 }
}

async function record() {
  const isNewUv = !document.cookie.split('; ').some((c) => c.startsWith(UV_COOKIE + '='))
  if (isNewUv) document.cookie = `${UV_COOKIE}=1; path=/; max-age=31536000; samesite=lax`
  try {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: location.href.split('#')[0], isNewUv }),
    })
    if (res.ok) counts.value = pick(await res.json()) ?? counts.value
  } catch {}
}

async function refresh() {
  if (document.visibilityState !== 'visible') return
  try {
    const res = await fetch(`${API}?url=${encodeURIComponent(location.href.split('#')[0])}`)
    if (res.ok) counts.value = pick(await res.json()) ?? counts.value
  } catch {}
}

onMounted(() => {
  record()
  timer = setInterval(refresh, REFRESH_MS)
  document.addEventListener('visibilitychange', refresh)
})
onUnmounted(() => {
  clearInterval(timer)
  document.removeEventListener('visibilitychange', refresh)
})
watch(() => route.path, () => record())
</script>

<template>
  <div class="visitor-count" v-if="counts">
    <span>访客 <b>{{ counts.site_uv }}</b> 人</span>
    <span>总浏览 <b>{{ counts.site_pv }}</b> 次</span>
    <span>本页浏览 <b>{{ counts.page_pv }}</b> 次</span>
  </div>
</template>

<style scoped>
.visitor-count {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 4px 16px;
  padding: 16px 24px 24px;
  font-size: 13px;
  color: var(--vp-c-text-2);
}
.visitor-count b { color: var(--vp-c-brand-1); font-weight: 600; font-variant-numeric: tabular-nums; }
</style>
