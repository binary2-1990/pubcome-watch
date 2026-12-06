import { eq } from 'drizzle-orm'
import { SITE } from '~~/shared/site'

/** メールのワンクリック配信停止（GET=リンク、POST=List-Unsubscribe-Post） */
export default defineEventHandler(async (event) => {
  const { u, t } = getQuery(event) as { u?: string; t?: string }
  const { secret } = jobCtx(event.context.cloudflare?.env ?? {}, event).cfg
  const ok = !!u && !!t && t === (await unsubscribeToken(secret, u))
  if (ok) await useDb(event).update(schema.watches).set({ emailEnabled: false }).where(eq(schema.watches.userId, u!))
  if (event.method === 'POST') return ok ? 'ok' : createError({ statusCode: 400 })
  setHeader(event, 'Content-Type', 'text/html; charset=utf-8')
  const msg = ok ? '配信を停止しました。管理画面からいつでも再開できます。' : 'リンクが正しくありません。管理画面から配信設定を変更してください。'
  return `<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${SITE.name}</title>
<body style="font-family:-apple-system,'Hiragino Sans','Noto Sans JP',sans-serif;background:#f3f9fc;color:#0e2a3b;display:grid;place-items:center;min-height:90vh;margin:0">
<div style="background:#fff;border:1px solid #d5e9f3;border-radius:12px;padding:32px;max-width:420px;text-align:center"><p>${msg}</p><a href="/dashboard" style="color:#0f7fb3">管理画面へ</a></div></body></html>`
})
