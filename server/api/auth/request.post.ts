import { and, count, eq, gt } from 'drizzle-orm'
import { z } from 'zod'
import { SITE } from '~~/shared/site'

const Body = z.object({ email: z.string().trim().toLowerCase().email().max(200) })

/** ログインリンクをメールで送る（未登録でも同じ動き：登録とログインを1本化） */
export default defineEventHandler(async (event) => {
  const { email } = await readValidatedBody(event, Body.parse)
  const db = useDb(event)
  // 連打・いたずら防止：同じアドレスへは15分に5通まで
  const [{ n }] = await db
    .select({ n: count() })
    .from(schema.loginTokens)
    .where(and(eq(schema.loginTokens.email, email), gt(schema.loginTokens.expiresAt, new Date())))
  if (n >= 5) throw createError({ statusCode: 429, message: '短時間に何度も送信されました。15分ほどしてからお試しください。' })
  const token = randomToken()
  await db.insert(schema.loginTokens).values({
    tokenHash: await sha256(token),
    email,
    expiresAt: new Date(Date.now() + 15 * 60_000),
  })
  const base = useRuntimeConfig(event).public.siteUrl.replace(/\/$/, '')
  const link = `${base}/auth/verify?token=${encodeURIComponent(token)}`
  const sent = await sendMail(event, {
    to: email,
    subject: `【${SITE.shortName}】ログインリンク`,
    text: `下のリンクを開くとログインできます（15分以内・1回限り）。\n${link}\n\n心当たりがない場合はこのメールを破棄してください。`,
    html: mailLayout(
      'ログインリンク',
      `<p>下のボタンを押すとログインできます（15分以内・1回限り）。</p>
<p style="margin:24px 0"><a href="${link}" style="background:#2a86b8;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;display:inline-block">ログインする</a></p>
<p style="font-size:12px;color:#5d7b8c">心当たりがない場合はこのメールを破棄してください。</p>`,
      SITE.name,
    ),
  })
  // メール未設定（開発中）のときだけリンクを返す
  return { ok: true, devLink: sent ? undefined : link }
})
