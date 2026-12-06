import { desc, gt } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const watch = await watchOf(event, user)
  const plan = planOf(user)
  // 直近30日に取得した案件のうち、いまのキーワードに一致するもの（画面の確認用）
  const recent = await useDb(event)
    .select()
    .from(schema.items)
    .where(gt(schema.items.fetchedAt, new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)))
    .orderBy(desc(schema.items.noticeDate))
  const matches = selectMatches(recent, watch, new Date(0))
    .slice(0, 20)
    .map(({ item, hits }) => ({ ...item, summary: plan.summary ? item.summary : null, hits }))
  return {
    keywords: watch.keywords,
    includeResults: watch.includeResults,
    emailEnabled: watch.emailEnabled,
    lastSentAt: watch.lastSentAt,
    plan,
    tracked: recent.length,
    matches,
  }
})
