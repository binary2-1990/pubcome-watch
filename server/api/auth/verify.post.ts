import { and, eq, gt, lt } from 'drizzle-orm'
import { z } from 'zod'

const Body = z.object({ token: z.string().min(20).max(100) })

export default defineEventHandler(async (event) => {
  const { token } = await readValidatedBody(event, Body.parse)
  const db = useDb(event)
  const now = new Date()
  const hash = await sha256(token)
  const row = await db.query.loginTokens.findFirst({
    where: and(eq(schema.loginTokens.tokenHash, hash), gt(schema.loginTokens.expiresAt, now)),
  })
  // 使い捨て：使ったものと期限切れは消す
  await db.delete(schema.loginTokens).where(eq(schema.loginTokens.tokenHash, hash))
  await db.delete(schema.loginTokens).where(lt(schema.loginTokens.expiresAt, now))
  if (!row) throw createError({ statusCode: 400, message: 'リンクの有効期限が切れています。もう一度メールを送ってください。' })

  let user = await db.query.users.findFirst({ where: eq(schema.users.email, row.email) })
  if (!user) {
    ;[user] = await db.insert(schema.users).values({ id: newId(), email: row.email, createdAt: now }).returning()
  }
  await setUserSession(event, { user: { id: user!.id, email: user!.email } })
  return { ok: true }
})
