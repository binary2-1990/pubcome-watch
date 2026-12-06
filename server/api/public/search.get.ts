import { desc, gt } from 'drizzle-orm'
import { matchKeywords } from '~~/shared/egov'

/** トップページの「試してみる」用。直近60日の案件からキーワードで探す（要約は出さない） */
export default defineEventHandler(async (event) => {
  const q = String(getQuery(event).q ?? '').trim().slice(0, 30)
  const rows = await useDb(event)
    .select({ id: schema.items.id, kind: schema.items.kind, title: schema.items.title, url: schema.items.url, org: schema.items.org, noticeDate: schema.items.noticeDate, deadline: schema.items.deadline, category: schema.items.category })
    .from(schema.items)
    .where(gt(schema.items.fetchedAt, new Date(Date.now() - 60 * 24 * 60 * 60 * 1000)))
    .orderBy(desc(schema.items.noticeDate))
  setHeader(event, 'Cache-Control', 'public, max-age=600')
  const hits = q ? rows.filter((r) => matchKeywords(r, [q]).length) : []
  return { tracked: rows.length, total: hits.length, items: hits.slice(0, 8) }
})
