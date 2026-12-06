<script setup lang="ts">
import { SITE, yen } from '~~/shared/site'
defineProps<{ freeItems: string[]; paidItems: string[] }>()
const yearlySaving = SITE.priceMonthly * 12 - SITE.priceYearly
</script>
<template>
  <section id="pricing" class="section line">
    <div class="wrap">
      <span class="eyebrow">Pricing</span>
      <h2>料金</h2>
      <p class="lead">まず無料で試して、続けて使うときだけ有料プランへ。いつでも解約できます。</p>
      <div class="grid2" style="margin-top:32px">
        <div class="card plan">
          <div class="muted">無料プラン</div>
          <div class="price">0<small>円</small></div>
          <ul><li v-for="i in freeItems" :key="i">{{ i }}</li></ul>
          <NuxtLink to="/login" class="btn secondary" style="margin-top:auto" data-track="pricing_free">無料で始める</NuxtLink>
        </div>
        <div class="card plan featured">
          <div class="muted">有料プラン</div>
          <div class="price">{{ SITE.priceMonthly.toLocaleString() }}<small>円／月（税込）</small></div>
          <div class="small">年払いは{{ yen(SITE.priceYearly) }}（{{ yen(yearlySaving) }}お得）</div>
          <ul><li v-for="i in paidItems" :key="i">{{ i }}</li></ul>
          <NuxtLink to="/login" class="btn arrow" style="margin-top:auto" data-track="pricing_paid">無料で試してから申し込む</NuxtLink>
        </div>
      </div>
      <p class="muted" style="margin-top:16px">クレジットカード決済（Stripe）。解約は管理画面からいつでもでき、次回更新日以降の請求は発生しません。</p>
    </div>
  </section>
</template>
