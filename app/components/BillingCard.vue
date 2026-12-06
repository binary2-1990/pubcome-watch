<script setup lang="ts">
import { SITE, yen } from '~~/shared/site'
const props = withDefaults(defineProps<{ me: { paid: boolean; subscriptionStatus: string | null; usage: { limit: number; used: number; remaining: number } }; showUsage?: boolean; note?: string }>(), { showUsage: true, note: '' })
const error = ref('')
const busy = ref(false)
async function go(path: string, body?: object) {
  error.value = ''
  busy.value = true
  if (path.endsWith('checkout')) track('begin_checkout', body)
  try {
    const { url } = await $fetch<{ url: string | null }>(path, { method: 'POST', body })
    if (url) window.location.href = url
  } catch (e) {
    error.value = apiError(e)
  } finally {
    busy.value = false
  }
}
const pct = computed(() => Math.min(100, Math.round((props.me.usage.used / Math.max(1, props.me.usage.limit)) * 100)))
</script>
<template>
  <div class="card">
    <div class="row" style="justify-content:space-between">
      <div>
        <div class="muted">ご契約</div>
        <strong>{{ me.paid ? '有料プラン' : '無料プラン' }}</strong>
        <span v-if="me.subscriptionStatus === 'past_due'" class="tag ng" style="margin-left:8px">お支払いの確認が必要です</span>
      </div>
      <div v-if="showUsage" style="min-width:200px;flex:1;max-width:320px">
        <div class="muted">今月の利用 {{ me.usage.used }} / {{ me.usage.limit }} 回</div>
        <div class="meter"><i :style="{ width: pct + '%' }" /></div>
      </div>
      <div v-if="note" class="muted" style="flex:1;max-width:360px">{{ note }}</div>
    </div>
    <div class="row" style="margin-top:16px">
      <template v-if="!me.paid">
        <button :disabled="busy" @click="go('/api/billing/checkout', { interval: 'month' })">月額{{ yen(SITE.priceMonthly) }}で申し込む</button>
        <button class="secondary" :disabled="busy" @click="go('/api/billing/checkout', { interval: 'year' })">年額{{ yen(SITE.priceYearly) }}</button>
      </template>
      <button v-else class="secondary" :disabled="busy" @click="go('/api/billing/portal')">支払い方法・解約</button>
    </div>
    <p v-if="error" class="err" style="margin-top:8px">{{ error }}</p>
  </div>
</template>
