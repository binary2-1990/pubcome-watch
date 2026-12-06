<script setup lang="ts">
import { SITE } from '~~/shared/site'
definePageMeta({ middleware: 'auth' })
useHead({ title: '管理画面' })
const route = useRoute()
const { data: me } = await useFetch('/api/me')
const { data, refresh } = await useFetch('/api/settings')
const keywords = ref<string[]>([...(data.value?.keywords ?? [])])
const includeResults = ref(data.value?.includeResults ?? true)
const emailEnabled = ref(data.value?.emailEnabled ?? true)
const input = ref('')
const error = ref('')
const saved = ref(false)
const busy = ref(false)
const max = computed(() => data.value?.plan.keywords ?? SITE.plans.free.keywords)
function add() {
  for (const k of input.value.split(/[,、\n]/).map((s) => s.trim()).filter(Boolean)) {
    if (!keywords.value.includes(k)) keywords.value.push(k)
  }
  input.value = ''
  saved.value = false
}
function remove(k: string) {
  keywords.value = keywords.value.filter((x) => x !== k)
  saved.value = false
}
async function save() {
  if (input.value.trim()) add()
  error.value = ''
  busy.value = true
  try {
    const res = await $fetch('/api/settings', { method: 'PUT', body: { keywords: keywords.value, includeResults: includeResults.value, emailEnabled: emailEnabled.value } })
    keywords.value = res.keywords
    track('feature_use', { feature: 'save_keywords', count: res.keywords.length })
    saved.value = true
    await refresh()
  } catch (e) {
    error.value = apiError(e)
  } finally {
    busy.value = false
  }
}
const SUGGEST = ['旅館業', '食品表示', '個人情報', '労働基準', '建築基準', '介護報酬', '電気通信', '道路運送']
</script>
<template>
  <div class="page">
    <div class="wrap">
      <div class="dash-head">
        <div>
          <span class="eyebrow">Dashboard</span>
          <h1 style="font-size:26px;margin:0">配信の設定</h1>
        </div>
        <span class="muted">{{ me?.email }}</span>
      </div>
      <div v-if="route.query.billing === 'success'" class="notice" style="margin-bottom:16px">お申し込みありがとうございます。有料プランが有効になりました（反映まで数秒かかることがあります）。</div>
      <BillingCard
        v-if="me"
        :me="me"
        :show-usage="false"
        :note="me.paid ? `毎朝、該当があった日にAI要約つきで届きます。キーワードは${SITE.plans.paid.keywords}個まで。` : `無料プランは毎週月曜の朝に届きます（要約なし、キーワード${SITE.plans.free.keywords}個まで）。`"
      />

      <div class="grid2" style="margin-top:16px;align-items:start">
        <div class="card">
          <h2 style="font-size:18px;margin:0 0 4px">キーワード</h2>
          <p class="muted" style="margin:0 0 16px">件名・カテゴリー・所管省庁の名前に含まれていれば通知します。{{ keywords.length }} / {{ max }} 個</p>
          <div class="chips">
            <span v-for="k in keywords" :key="k" class="chip">{{ k }}<button type="button" class="x" :aria-label="`${k}を削除`" @click="remove(k)">×</button></span>
            <span v-if="!keywords.length" class="muted">まだありません</span>
          </div>
          <form class="row" style="margin-top:14px" @submit.prevent="add">
            <input v-model="input" placeholder="例：旅館業、食品表示" style="flex:1;min-width:180px">
            <button class="secondary">追加</button>
          </form>
          <div class="hint">よく使われる例：
            <a v-for="s in SUGGEST" :key="s" href="#" style="margin-right:8px" @click.prevent="input = s; add()">{{ s }}</a>
          </div>
          <div class="stack" style="margin-top:20px">
            <label class="check"><input v-model="includeResults" type="checkbox" @change="saved = false"> 結果公示（意見募集の結果）も通知する</label>
            <label class="check"><input v-model="emailEnabled" type="checkbox" @change="saved = false"> メールで受け取る</label>
          </div>
          <div class="row" style="margin-top:20px">
            <button :disabled="busy" @click="save">保存する</button>
            <span v-if="saved" class="ok">保存しました</span>
          </div>
          <p v-if="error" class="err">{{ error }}</p>
        </div>

        <div class="card" style="margin-top:0">
          <h2 style="font-size:18px;margin:0 0 4px">最近30日の一致</h2>
          <p class="muted" style="margin:0 0 12px">保存したキーワードで、直近に公示された{{ data?.tracked ?? 0 }}件から探した結果です。</p>
          <ItemList v-if="data?.matches.length" :items="data.matches" />
          <p v-else class="muted">一致する案件はまだありません。キーワードを短く（例：「旅館業法」より「旅館業」）すると見つかりやすくなります。</p>
        </div>
      </div>
      <p class="muted" style="margin-top:20px">{{ SITE.disclaimer }}</p>
    </div>
  </div>
</template>
<style scoped>
.chips { display: flex; flex-wrap: wrap; gap: 8px; }
.chip { display: inline-flex; align-items: center; gap: 4px; background: var(--tint); color: var(--primary); border-radius: 999px; padding: 4px 6px 4px 14px; font-size: 14px; font-weight: 600; }
.chip .x { background: transparent; border: 0; color: var(--primary); padding: 0 8px; font-size: 15px; line-height: 1; }
.chip .x:hover { background: var(--tint-2); color: var(--primary); }
.check { display: flex; gap: 10px; align-items: center; font-size: 14px; color: var(--ink-2); }
.check input { width: auto; }
</style>
