import { eq } from 'drizzle-orm'
import type { H3Event } from 'h3'
import { SITE } from '~~/shared/site'
import type { User } from '../db/schema'

export const planOf = (user: User) => (isPaid(user) ? SITE.plans.paid : SITE.plans.free)

export async function watchOf(event: H3Event, user: User) {
  const db = useDb(event)
  const row = await db.query.watches.findFirst({ where: eq(schema.watches.userId, user.id) })
  if (row) return row
  const created = { userId: user.id, keywords: [], includeResults: true, emailEnabled: true, lastSentAt: null }
  await db.insert(schema.watches).values(created).onConflictDoNothing()
  return created
}
