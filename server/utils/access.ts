import { eq } from 'drizzle-orm'
import type { H3Event } from 'h3'
import { SITE } from '~~/shared/site'
import { schema, useDb } from './db'

export function isPaid(user: Pick<schema.User, 'subscriptionStatus'>) {
  return user.subscriptionStatus === 'active' || user.subscriptionStatus === 'trialing'
}

export const thisMonth = (now = new Date()) => now.toISOString().slice(0, 7)

/** 今月の残り回数 */
export function usageOf(user: Pick<schema.User, 'subscriptionStatus' | 'usageMonth' | 'usageCount'>, now = new Date()) {
  const limit = isPaid(user) ? SITE.limits.paid : SITE.limits.free
  const used = user.usageMonth === thisMonth(now) ? user.usageCount : 0
  return { limit, used, remaining: Math.max(0, limit - used) }
}

export async function requireUser(event: H3Event) {
  const session = await requireUserSession(event)
  const user = await useDb(event).query.users.findFirst({ where: eq(schema.users.id, session.user.id) })
  if (!user) {
    await clearUserSession(event)
    throw createError({ statusCode: 401, message: 'ログインし直してください' })
  }
  return user
}

/** AI利用を1回消費する（上限超過は402） */
export async function consumeUsage(event: H3Event, user: schema.User) {
  const u = usageOf(user)
  if (u.remaining <= 0) {
    throw createError({
      statusCode: 402,
      message: isPaid(user)
        ? `今月の上限（${u.limit}回）に達しました。来月1日にリセットされます。`
        : `無料枠（月${u.limit}回）を使い切りました。有料プランで月${SITE.limits.paid}回まで使えます。`,
    })
  }
  await useDb(event)
    .update(schema.users)
    .set({ usageMonth: thisMonth(), usageCount: u.used + 1 })
    .where(eq(schema.users.id, user.id))
}
