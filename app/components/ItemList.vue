<script setup lang="ts">
import { KIND_LABEL, type ItemKind } from '~~/shared/egov'
defineProps<{ items: { id: string; kind: string; title: string; url: string; org: string; noticeDate: string | null; deadline: string | null; summary?: string | null; hits?: string[] }[] }>()
</script>
<template>
  <ul class="items">
    <li v-for="it in items" :key="it.id">
      <div class="meta">
        <span class="tag" :class="it.kind === 'open' ? '' : 'ok'">{{ KIND_LABEL[it.kind as ItemKind] }}</span>
        <span v-if="it.kind === 'open' && it.deadline">締切 {{ it.deadline }}</span>
        <span v-else-if="it.noticeDate">公示 {{ it.noticeDate }}</span>
        <span>{{ it.org }}</span>
      </div>
      <a :href="it.url" target="_blank" rel="noopener" class="title">{{ it.title }}</a>
      <p v-if="it.summary" class="summary">{{ it.summary }}</p>
      <div v-if="it.hits?.length" class="hits">一致：{{ it.hits.join('、') }}</div>
    </li>
  </ul>
</template>
<style scoped>
.items { list-style: none; margin: 0; padding: 0; }
.items li { padding: 16px 0; border-top: 1px solid var(--line); }
.items li:first-child { border-top: 0; padding-top: 4px; }
.meta { display: flex; gap: 12px; flex-wrap: wrap; align-items: center; font-size: 12px; color: var(--muted); }
.title { display: block; margin: 6px 0 2px; font-weight: 700; color: var(--ink); text-decoration: none; line-height: 1.6; }
.title:hover { color: var(--primary); }
.summary { margin: 6px 0 0; font-size: 14px; color: var(--ink-2); background: var(--tint); border-radius: 8px; padding: 10px 14px; }
.hits { margin-top: 6px; font-size: 12px; color: var(--primary); }
</style>
