<script setup lang="ts">
import { useData, useRoute, withBase } from 'vitepress'
import GiscusThread from './GiscusThread.vue'
import { categories } from './giscus'

const { frontmatter } = useData()
const route = useRoute()
</script>

<template>
  <section v-if="frontmatter.comments !== false" class="page-comments">
    <h2 class="page-comments-title">讨论这一页</h2>
    <p class="page-comments-tip">
      用 GitHub 账号登录就能发言。对事不对人，观点尽量带上依据。更多话题去
      <a :href="withBase('/forum')">论坛</a>。
    </p>
    <GiscusThread :key="route.path" :category="categories.general" mapping="pathname" />
  </section>
</template>
