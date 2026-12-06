/**
 * 手動実行・外部cron用（Cloudflare の Cron Triggers が基本）。
 *   curl -X POST -H "Authorization: Bearer $CRON_SECRET" "https://.../api/cron/run?job=fetch"
 * job = fetch | digest | seed（seedは開発環境のみ）
 */
export default defineEventHandler(async (event) => {
  const secret = useRuntimeConfig(event).cronSecret
  const auth = getHeader(event, 'authorization')
  if (!import.meta.dev && (!secret || auth !== `Bearer ${secret}`)) throw createError({ statusCode: 401, message: 'unauthorized' })
  const ctx = jobCtx(event.context.cloudflare?.env ?? {}, event)
  const job = getQuery(event).job
  if (job === 'fetch') return fetchFeeds(ctx)
  if (job === 'digest') return { fetched: await fetchFeeds(ctx), digest: await sendDigests(ctx) }
  if (job === 'seed' && import.meta.dev) return { added: await seedSample(ctx) }
  throw createError({ statusCode: 400, message: 'job = fetch | digest' })
})
