<script setup lang="ts">
import { onMounted, ref } from 'vue'
import GiscusThread from './GiscusThread.vue'
import { categories } from './giscus'

const boards = [
  { key: 'general', name: '综合讨论', desc: 'pstack 的用法、设计取舍、和别的工作流的对比。', category: categories.general },
  { key: 'qa', name: '问答', desc: '用 pstack 时碰到的具体问题。回答被采纳后会在 GitHub 上标记为已解决。', category: categories.qa },
  { key: 'ideas', name: '建议与纠错', desc: '译文不准、讲解有误、站点想加的内容，都发在这里。', category: categories.ideas },
  { key: 'kdev', name: 'kdev', desc: '站长的开源项目 kdev：带着 AI 做移动端。', category: categories.show },
] as const

const active = ref<(typeof boards)[number]['key']>('general')

function pick(key: (typeof boards)[number]['key']) {
  active.value = key
  history.replaceState(null, '', `#${key}`)
}

onMounted(() => {
  const hash = location.hash.slice(1)
  if (boards.some((b) => b.key === hash)) active.value = hash as typeof active.value
})
</script>

<template>
  <div class="forum">
    <div class="forum-tabs" role="tablist">
      <button
        v-for="b in boards"
        :key="b.key"
        role="tab"
        :aria-selected="active === b.key"
        :class="['forum-tab', { active: active === b.key }]"
        @click="pick(b.key)"
      >
        {{ b.name }}
      </button>
    </div>
    <template v-for="b in boards" :key="b.key">
      <div v-if="active === b.key" class="forum-board">
        <p class="forum-desc">{{ b.desc }}</p>
        <GiscusThread :category="b.category" mapping="specific" :term="`论坛 · ${b.name}`" />
      </div>
    </template>
  </div>
</template>
