<script setup lang="ts">
const route = useRoute()
const { fetch: refreshSession } = useUserSession()
const error = ref('')
onMounted(async () => {
  try {
    await $fetch('/api/auth/verify', { method: 'POST', body: { token: String(route.query.token ?? '') } })
    await refreshSession()
    track('login')
    await navigateTo('/dashboard', { replace: true })
  } catch (e) {
    error.value = apiError(e)
  }
})
</script>
<template>
  <div class="page">
    <div class="wrap narrow center">
      <p v-if="!error">ログインしています…</p>
      <template v-else>
        <p class="err">{{ error }}</p>
        <NuxtLink to="/login" class="btn">ログイン画面へ</NuxtLink>
      </template>
    </div>
  </div>
</template>
