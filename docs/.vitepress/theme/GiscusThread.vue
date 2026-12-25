<script setup lang="ts">
import Giscus from '@giscus/vue'
import { useData } from 'vitepress'
import { giscusRepo } from './giscus'

const props = defineProps<{
  category: { name: string; id: string }
  mapping: 'pathname' | 'specific'
  term?: string
}>()
const { isDark } = useData()
</script>

<template>
  <ClientOnly>
    <Giscus
      :key="(term ?? '') + category.id"
      :repo="giscusRepo.repo"
      :repo-id="giscusRepo.repoId"
      :category="category.name"
      :category-id="category.id"
      :mapping="mapping"
      :term="term"
      strict="0"
      reactions-enabled="1"
      emit-metadata="0"
      input-position="top"
      lang="zh-CN"
      loading="lazy"
      :theme="isDark ? 'dark' : 'light'"
    />
  </ClientOnly>
</template>
