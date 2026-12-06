export default defineTask({
  meta: { name: 'pubcome:fetch', description: 'e-GovのパブコメRSSを取得して保存する' },
  async run({ context }) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const env = (context as any)?.cloudflare?.env
    if (!env?.DB) return { result: 'skipped: no DB binding' }
    return { result: await fetchFeeds(jobCtx(env)) }
  },
})
