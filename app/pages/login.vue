<script setup lang="ts">
import { SITE } from '~~/shared/site'
useHead({ title: `ログイン・新規登録 | ${SITE.name}` })
const { loggedIn } = useUserSession()
if (loggedIn.value) await navigateTo('/dashboard')
const email = ref('')
const sent = ref(false)
const devLink = ref<string | undefined>()
const error = ref('')
const busy = ref(false)
async function submit() {
  error.value = ''
  busy.value = true
  try {
    const res = await $fetch('/api/auth/request', { method: 'POST', body: { email: email.value } })
    sent.value = true
    track('sign_up_start')
    devLink.value = res.devLink
  } catch (e) {
    error.value = apiError(e)
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <div class="page">
    <div class="wrap narrow">
      <span class="eyebrow">Sign in</span>
      <h1 style="font-size:26px">ログイン・新規登録</h1>
      <p class="muted">メールアドレスにログイン用のリンクを送ります。パスワードは不要です。初めての方はそのまま無料で登録されます。</p>
      <div class="card" style="margin-top:24px">
        <form v-if="!sent" @submit.prevent="submit">
          <label for="email">メールアドレス</label>
          <input id="email" v-model="email" type="email" required autocomplete="email" placeholder="you@example.com">
          <p v-if="error" class="err">{{ error }}</p>
          <button :disabled="busy" style="width:100%;margin-top:20px">{{ busy ? '送信中…' : 'ログインリンクを送る' }}</button>
        </form>
        <div v-else class="stack">
          <p><strong>{{ email }}</strong> にリンクを送りました。15分以内にメールのリンクを開いてください。</p>
          <p class="muted">届かない場合は迷惑メールフォルダもご確認ください。</p>
          <div v-if="devLink" class="notice warn">
            開発モード（メール未設定）のため、リンクをここに表示しています。<br>
            <NuxtLink :to="devLink.replace(/^https?:\/\/[^/]+/, '')">ログインする</NuxtLink>
          </div>
          <button class="secondary" @click="sent = false">別のアドレスで送る</button>
        </div>
      </div>
      <p class="muted" style="margin-top:16px">登録すると<NuxtLink to="/legal/terms">利用規約</NuxtLink>と<NuxtLink to="/legal/privacy">プライバシーポリシー</NuxtLink>に同意したものとみなします。</p>
    </div>
  </div>
</template>
