import type { H3Event } from 'h3'

export interface MailKeys { resendApiKey: string; mailFrom: string }
export interface MailMessage { to: string; subject: string; html: string; text: string; headers?: Record<string, string> }

/** Resend のHTTP APIで送信（Workersでも動く）。キー未設定なら送らず false を返す */
export async function sendMailWith(keys: MailKeys, msg: MailMessage) {
  if (!keys.resendApiKey) {
    console.info(`[mail:dev] to=${msg.to} subject=${msg.subject}\n${msg.text}`)
    return false
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${keys.resendApiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: keys.mailFrom, to: [msg.to], subject: msg.subject, html: msg.html, text: msg.text, headers: msg.headers }),
  })
  if (!res.ok) {
    console.error('[mail] failed', res.status, await res.text())
    throw createError({ statusCode: 502, message: 'メールを送れませんでした。時間をおいて再度お試しください。' })
  }
  return true
}

export function sendMail(event: H3Event, msg: MailMessage) {
  const { resendApiKey, mailFrom } = useRuntimeConfig(event)
  return sendMailWith({ resendApiKey, mailFrom }, msg)
}

/** シンプルなメールHTML（装飾は最小限） */
export function mailLayout(title: string, bodyHtml: string, siteName: string, footHtml = 'このメールは送信専用です。') {
  return `<!doctype html><html><body style="margin:0;background:#f3f9fc;font-family:-apple-system,'Hiragino Sans','Noto Sans JP',sans-serif;color:#0e2a3b">
<div style="max-width:560px;margin:0 auto;padding:32px 20px">
<div style="font-size:13px;letter-spacing:.08em;color:#2a86b8;margin-bottom:12px">${siteName}</div>
<div style="background:#fff;border:1px solid #d5e9f3;border-radius:12px;padding:24px">
<h1 style="font-size:18px;margin:0 0 16px">${title}</h1>${bodyHtml}</div>
<p style="font-size:12px;color:#5d7b8c;margin-top:16px;line-height:1.7">${footHtml}</p></div></body></html>`
}
