export default defineTask({
  meta: { name: 'pubcome:digest', description: '最新を取得してから、キーワードに一致した案件をメールする' },
  async run({ context }) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const env = (context as any)?.cloudflare?.env
    if (!env?.DB) return { result: 'skipped: no DB binding' }
    const ctx = jobCtx(env)
    const fetched = await fetchFeeds(ctx)
    return { result: { fetched, digest: await sendDigests(ctx) } }
  },
})
