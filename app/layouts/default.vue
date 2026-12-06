<script setup lang="ts">
import { SITE } from '~~/shared/site'
const { loggedIn, clear } = useUserSession()
const route = useRoute()
async function logout() {
  await $fetch('/api/auth/logout', { method: 'POST' })
  await clear()
  await navigateTo('/')
}
</script>
<template>
  <div>
    <header class="top no-print">
      <div class="wrap">
        <NuxtLink to="/" class="brand">{{ SITE.shortName }}</NuxtLink>
        <nav>
          <template v-if="route.path === '/'">
            <a href="#how" class="link">使い方</a>
            <a href="#pricing" class="link">料金</a>
            <a href="#faq" class="link">よくある質問</a>
          </template>
          <template v-if="loggedIn">
            <NuxtLink to="/dashboard" class="btn sm secondary">管理画面</NuxtLink>
            <button class="quiet sm" @click="logout">ログアウト</button>
          </template>
          <template v-else>
            <NuxtLink to="/login" class="btn sm" data-track="nav">無料で始める</NuxtLink>
          </template>
        </nav>
      </div>
    </header>
    <main><slot /></main>
    <footer class="foot no-print">
      <div class="wrap">
        <div>
          <NuxtLink to="/legal/tokushoho">特定商取引法に基づく表記</NuxtLink>
          <NuxtLink to="/legal/terms">利用規約</NuxtLink>
          <NuxtLink to="/legal/privacy">プライバシーポリシー</NuxtLink>
        </div>
        <div>運営：binary2</div>
      </div>
    </footer>
  </div>
</template>
