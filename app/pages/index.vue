<script setup lang="ts">
import { SITE } from '~~/shared/site'
useHead({ title: `${SITE.name}｜業界に関係するパブコメだけをメールで` })

const q = ref('')
const busy = ref(false)
const result = ref<{ tracked: number; total: number; items: { id: string; kind: string; title: string; url: string; org: string; noticeDate: string | null; deadline: string | null }[] } | null>(null)
async function search(word?: string) {
  if (word) q.value = word
  if (!q.value.trim()) return
  busy.value = true
  try {
    result.value = await $fetch('/api/public/search', { query: { q: q.value } })
    track('demo_use', { keyword_length: q.value.length, hits: result.value?.total ?? 0 })
  } finally {
    busy.value = false
  }
}

const faqs = [
  ['どこから情報を集めていますか？', 'デジタル庁が運営する「e-Govパブリック・コメント」が公開しているRSS（意見募集中の案件・結果公示の案件）を3時間ごとに取得しています。各省庁のサイトだけで告知される意見募集は対象外です。'],
  ['どんなキーワードを登録すればいいですか？', '業界名や法律名の一部（例：「旅館業」「食品表示」「介護報酬」）が向いています。件名・カテゴリー・問い合わせ先の部署名に含まれていれば一致します。短めの言葉の方が漏れにくくなります。'],
  ['AIの要約はどのくらい正確ですか？', '案件ページの本文をもとに、何が変わるか・誰に影響するか・いつからかを3文以内でまとめます。誤りを含むことがあるため、意見を出すかどうか決めるときは必ず原文をご確認ください。'],
  ['無料プランと有料プランの違いは？', `無料プランはキーワード${SITE.plans.free.keywords}個・毎週月曜の朝にまとめて届きます。有料プランはキーワード${SITE.plans.paid.keywords}個・毎朝（該当があった日だけ）届き、AIの要約がつきます。`],
  ['解約はどうすればいいですか？', '管理画面の「支払い方法・解約」からいつでも手続きできます。解約後は無料プランに戻り、配信は続きます。メール下部のリンクから配信だけ止めることもできます。'],
]
</script>

<template>
  <div>
    <section class="hero">
      <div class="wrap hero-grid">
        <div>
          <span class="eyebrow">業界団体・士業・事業者の方へ</span>
          <h1>関係するパブコメだけ、朝のメールで。</h1>
          <p class="lead">業界のキーワードを登録しておくと、e-Govに出た意見募集・結果公示のうち一致するものだけを届けます。何が変わるのかはAIが3文で要約。規制の変化を見落とさないために。</p>
          <div class="row">
            <NuxtLink to="/login" class="btn lg arrow" data-track="hero">無料で登録する</NuxtLink>
            <a href="#demo" class="btn lg secondary" data-track="hero_demo">キーワードで試す</a>
          </div>
          <p class="note">無料プランはキーワード{{ SITE.plans.free.keywords }}個・週1回。クレジットカード登録は不要です。</p>
        </div>
        <div class="preview" aria-hidden="true">
          <div class="bar"><span>届くメールの例</span><span>毎朝 7:00</span></div>
          <div class="mail-sub">キーワードに一致したパブコメ 2件</div>
          <div class="mail-item">
            <div class="m-meta"><span class="tag">意見募集</span>締切 2027-01-05　観光庁</div>
            <div class="m-title">住宅宿泊事業法施行要領（ガイドライン）の改正案に関する意見募集</div>
            <p class="m-sum">届出住宅の標識の記載事項と、宿泊者名簿の保存方法の見直しが示されています。主に住宅宿泊事業者と管理業者が対象です。2027年4月の施行が予定されています。</p>
            <div class="m-hit">一致：民泊、住宅宿泊</div>
          </div>
          <div class="mail-item">
            <div class="m-meta"><span class="tag ok">結果公示</span>公示 2026-12-04　厚生労働省</div>
            <div class="m-title">職業安定法施行規則の一部を改正する省令案に関する意見募集の結果について</div>
            <div class="m-hit">一致：職業安定法</div>
          </div>
          <p class="muted" style="margin:10px 0 0">※ 画面説明用の例です</p>
        </div>
      </div>
    </section>

    <section class="section line">
      <div class="wrap grid2" style="align-items:center">
        <div>
          <span class="eyebrow">Background</span>
          <h2>意見募集は、気づいたときには締切間近。</h2>
          <p class="lead">省令や告示、ガイドラインの改正案は、e-Govで原則30日以上の意見募集を経て決まります。ただ、毎日いくつも公示される案件を見て回るのは手間で、業界団体の事務局や士業の方、会社の総務・法務担当が手作業で確認しているのが実情です。</p>
          <p class="muted">参照：行政手続法 第39条（意見公募手続）、e-Govパブリック・コメント</p>
        </div>
        <div class="card">
          <table>
            <thead><tr><th>いまの確認方法</th><th>パブコメウォッチ</th></tr></thead>
            <tbody>
              <tr><td>e-Govの一覧を定期的に開く</td><td>一致したときだけメールが届く</td></tr>
              <tr><td>件名から関係ありそうか読む</td><td>AIの3文要約で判断できる</td></tr>
              <tr><td>締切をメモして管理</td><td>締切日をメールに記載</td></tr>
              <tr><td>結果公示は見落としがち</td><td>結果公示も同じキーワードで通知</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <section id="demo" class="section tint">
      <div class="wrap mid">
        <span class="eyebrow">Try it</span>
        <h2>キーワードで試す</h2>
        <p class="lead">登録前に、直近60日の案件から探してみてください（要約は登録後の配信に入ります）。</p>
        <form class="row" style="margin:20px 0 8px" @submit.prevent="search()">
          <input v-model="q" placeholder="例：食品表示" style="flex:1;min-width:200px" maxlength="30">
          <button :disabled="busy">探す</button>
        </form>
        <div class="hint">例：
          <a v-for="w in ['旅館業', '食品', '個人情報', '介護', '建築']" :key="w" href="#" style="margin-right:10px" @click.prevent="search(w)">{{ w }}</a>
        </div>
        <div v-if="result" class="card" style="margin-top:20px">
          <p class="muted" style="margin:0 0 8px">{{ result.tracked }}件中 {{ result.total }}件が一致<span v-if="result.total > result.items.length">（新しい{{ result.items.length }}件を表示）</span></p>
          <ItemList v-if="result.items.length" :items="result.items" />
          <p v-else class="muted" style="margin:0">一致する案件はありませんでした。登録しておくと、今後出たときにお知らせします。</p>
        </div>
      </div>
    </section>

    <section id="how" class="section">
      <div class="wrap">
        <span class="eyebrow">How it works</span>
        <h2>使い方は3ステップ</h2>
        <div class="steps" style="margin-top:32px">
          <div><h3>メールアドレスで登録</h3><p>パスワードは不要です。届いたリンクを押すとログインできます。</p></div>
          <div><h3>キーワードを登録</h3><p>業界名や法律名の一部を入れるだけ。直近の一致もその場で確認できます。</p></div>
          <div><h3>あとは待つだけ</h3><p>一致する案件が出たら、朝7時にメールが届きます。何もなければ届きません。</p></div>
        </div>
      </div>
    </section>

    <PricingSection
      :free-items="[`キーワード ${SITE.plans.free.keywords}個`, `配信 ${SITE.plans.free.frequency}`, '意見募集・結果公示', 'AI要約なし']"
      :paid-items="[`キーワード ${SITE.plans.paid.keywords}個まで`, `配信 ${SITE.plans.paid.frequency}`, '意見募集・結果公示', 'AIの3文要約つき']"
    />

    <section id="faq" class="section line">
      <div class="wrap mid">
        <span class="eyebrow">FAQ</span>
        <h2>よくある質問</h2>
        <details v-for="[q2, a] in faqs" :key="q2"><summary>{{ q2 }}</summary><p>{{ a }}</p></details>
      </div>
    </section>

    <section class="section tint center">
      <div class="wrap mid">
        <h2>まずは無料で、キーワードを3つ。</h2>
        <p class="lead">登録はメールアドレスだけ。合わなければ、メールのリンクからすぐに止められます。</p>
        <NuxtLink to="/login" class="btn lg arrow" data-track="footer">無料で登録する</NuxtLink>
      </div>
    </section>
  </div>
</template>
<style scoped>
.mail-sub { font-weight: 700; margin-bottom: 4px; }
.mail-item { padding: 12px 0; border-top: 1px solid var(--line); }
.mail-item:first-of-type { border-top: 0; }
.m-meta { display: flex; gap: 8px; align-items: center; font-size: 12px; color: var(--muted); }
.m-title { font-weight: 700; color: var(--primary); margin: 6px 0 4px; line-height: 1.55; }
.m-sum { margin: 4px 0; font-size: 13px; color: var(--ink-2); background: var(--tint); border-radius: 8px; padding: 8px 12px; }
.m-hit { font-size: 12px; color: var(--primary); }
</style>
