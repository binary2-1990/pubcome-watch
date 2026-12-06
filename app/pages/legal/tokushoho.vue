<script setup lang="ts">
import { SITE, priceLabel } from '~~/shared/site'
const c = useRuntimeConfig().public
useHead({ title: `特定商取引法に基づく表記 | ${SITE.name}` })
const disclose = '請求があった場合には遅滞なく開示いたします'
const rows: [string, string][] = [
  ['販売事業者', `${c.sellerName}（屋号）`],
  ['運営統括責任者', disclose],
  ['所在地', disclose],
  ['電話番号', disclose],
  ['メールアドレス', c.sellerEmail || '準備中'],
  ['販売価格', `${priceLabel}。無料プラン（キーワード${SITE.plans.free.keywords}個・週1回配信）は0円`],
  ['商品代金以外の必要料金', 'インターネット接続料金・通信料金はお客様のご負担となります'],
  ['支払方法', 'クレジットカード（Stripe）'],
  ['支払時期', '申込時に初回決済、以降は毎月（年払いは毎年）同日に自動更新・決済'],
  ['提供時期', '決済完了後、直ちにご利用いただけます'],
  ['返品・キャンセル', 'デジタルサービスの性質上、決済後の返金はいたしません。解約は管理画面からいつでも可能で、次回更新日以降の請求は発生しません'],
  ['動作環境', '最新版の Chrome / Safari / Edge'],
  ...SITE.extraTokushoho,
]
</script>
<template>
  <div class="page legal">
    <div class="wrap mid">
      <h1 style="font-size:26px">特定商取引法に基づく表記</h1>
      <div class="card"><table><tbody><tr v-for="[k, v] in rows" :key="k"><th style="width:32%">{{ k }}</th><td>{{ v }}</td></tr></tbody></table></div>
    </div>
  </div>
</template>
