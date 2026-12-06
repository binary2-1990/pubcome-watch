import { and, eq, gt, inArray, lt } from 'drizzle-orm'
import type { H3Event } from 'h3'
import { FEEDS, KIND_LABEL, matchKeywords, parseFeed, type FeedItem, type ItemKind } from '~~/shared/egov'
import { SITE } from '~~/shared/site'
import { SAMPLE_ITEMS } from '~~/shared/sample'

type Item = typeof schema.items.$inferSelect

/** cron（イベントなし）とAPI（イベントあり）の両方から使う実行環境 */
export interface JobCtx {
  db: Db
  cfg: { anthropicApiKey: string; resendApiKey: string; mailFrom: string; siteUrl: string; secret: string }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function jobCtx(env: Record<string, any>, event?: H3Event): JobCtx {
  const rc = useRuntimeConfig(event)
  const pick = (name: string, fallback: string) => (typeof env[name] === 'string' && env[name] ? (env[name] as string) : fallback)
  return {
    db: dbFromBinding(env.DB),
    cfg: {
      anthropicApiKey: pick('NUXT_ANTHROPIC_API_KEY', rc.anthropicApiKey),
      resendApiKey: pick('NUXT_RESEND_API_KEY', rc.resendApiKey),
      mailFrom: pick('NUXT_MAIL_FROM', rc.mailFrom),
      siteUrl: pick('NUXT_PUBLIC_SITE_URL', rc.public.siteUrl).replace(/\/$/, ''),
      secret: pick('NUXT_SESSION_PASSWORD', (rc.session as { password?: string }).password ?? ''),
    },
  }
}

const DAY = 24 * 60 * 60 * 1000
const chunk = <T>(a: T[], n: number) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n))
const rowId = (it: Pick<FeedItem, 'kind' | 'id'>) => `${it.kind}-${it.id}`

/** RSSを取得して新しい案件だけ保存する。古い案件（180日超）は消す */
export async function fetchFeeds(ctx: JobCtx, now = new Date()) {
  const found: FeedItem[] = []
  for (const kind of Object.keys(FEEDS) as ItemKind[]) {
    try {
      const res = await fetch(FEEDS[kind], { headers: { 'User-Agent': `${SITE.id} (RSS reader)` }, signal: AbortSignal.timeout(15000) })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      found.push(...parseFeed(await res.text(), kind))
    } catch (e) {
      console.error(`[fetch] ${kind}`, e)
    }
  }
  const added = await saveItems(ctx, found, now)
  await ctx.db.delete(schema.items).where(lt(schema.items.fetchedAt, new Date(now.getTime() - 180 * DAY)))
  return { found: found.length, added }
}

export async function saveItems(ctx: JobCtx, list: FeedItem[], now = new Date()) {
  const ids = [...new Set(list.map(rowId))]
  const existing = new Set<string>()
  for (const part of chunk(ids, 90)) {
    for (const r of await ctx.db.select({ id: schema.items.id }).from(schema.items).where(inArray(schema.items.id, part))) existing.add(r.id)
  }
  const fresh = list.filter((it, i, a) => !existing.has(rowId(it)) && a.findIndex((x) => rowId(x) === rowId(it)) === i)
  for (const part of chunk(fresh, 40)) {
    const stmts = part.map((it) =>
      ctx.db.insert(schema.items).values({ ...it, id: rowId(it), fetchedAt: now }).onConflictDoNothing(),
    )
    await ctx.db.batch(stmts as [(typeof stmts)[0], ...typeof stmts])
  }
  return fresh.length
}

/** 開発用：外部に出られない環境でも画面を確認できるようにサンプルを入れる */
export async function seedSample(ctx: JobCtx, now = new Date()) {
  return saveItems(ctx, SAMPLE_ITEMS, now)
}

// ---- AI要約（有料プランの通知に入る。案件ごとに1回だけ作り、全員で共有する） ----

const SYSTEM = `あなたは日本の行政手続と規制に詳しいアナリストです。e-Govパブリック・コメント案件のページ本文から、事業者が「自分に関係あるか」を数秒で判断できる要約を作ります。
- 3文以内・合計200字以内。(1)何が変わるのか (2)主に影響を受ける人・事業者 (3)施行予定時期（書かれていれば）の順に書く
- 本文に書かれていないことは書かない。推測しない。分からない項目は省く
- 見出し・箇条書き・記号は使わず、です・ます調の平文で書く`

function pageText(html: string) {
  return html
    .replace(/<(script|style|nav|header|footer)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&(amp|lt|gt|quot);/g, (_, e: string) => ({ amp: '&', lt: '<', gt: '>', quot: '"' })[e]!)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 8000)
}

export async function summarizeItem(ctx: JobCtx, item: Item): Promise<string> {
  let summary = ''
  if (!ctx.cfg.anthropicApiKey) {
    summary = import.meta.dev ? `（開発モードの要約）${item.title}について、案の内容と影響を受ける事業者、施行時期をここに3文以内で表示します。` : ''
  } else {
    try {
      const res = await fetch(item.url, { headers: { 'User-Agent': `${SITE.id} (summary)` }, signal: AbortSignal.timeout(15000) })
      const body = res.ok ? pageText(await res.text()) : ''
      const msg = await useAnthropic(undefined, ctx.cfg.anthropicApiKey).beta.messages.create({
        model: MODEL,
        max_tokens: 1024,
        system: [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } }],
        output_config: { effort: 'low' },
        messages: [
          {
            role: 'user',
            content: `件名：${item.title}\n種別：${KIND_LABEL[item.kind as ItemKind]}\nカテゴリー：${item.category}\n所管：${item.org}\n\nページ本文：\n${body || '（本文を取得できませんでした。件名だけから分かる範囲で、推測せずに書いてください）'}`,
          },
        ],
        ...FALLBACK,
      })
      if (msg.stop_reason !== 'refusal') {
        summary = msg.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('').trim().slice(0, 400)
      }
    } catch (e) {
      console.error('[summary]', item.id, e)
    }
  }
  // 空文字は「試したが作れなかった」の意味（毎回やり直さない）
  await ctx.db.update(schema.items).set({ summary }).where(eq(schema.items.id, item.id))
  return summary
}

// ---- 配信 ----

export async function unsubscribeToken(secret: string, userId: string) {
  return (await sha256(`${secret}:unsubscribe:${userId}`)).slice(0, 32)
}

export const jstDay = (now: Date) => new Date(now.getTime() + 9 * 60 * 60 * 1000).getUTCDay()

export function selectMatches(list: Item[], watch: { keywords: string[]; includeResults: boolean }, since: Date) {
  return list
    .filter((it) => it.fetchedAt > since && (watch.includeResults || it.kind === 'open'))
    .map((it) => ({ item: it, hits: matchKeywords(it, watch.keywords) }))
    .filter((m) => m.hits.length)
    .sort((a, b) => (b.item.noticeDate ?? '').localeCompare(a.item.noticeDate ?? ''))
}

function digestMail(siteName: string, siteUrl: string, matches: ReturnType<typeof selectMatches>, withSummary: boolean, unsubUrl: string) {
  const rows = matches.map(({ item, hits }) => {
    const when = item.kind === 'open' && item.deadline ? `締切 ${item.deadline}` : item.noticeDate ? `公示 ${item.noticeDate}` : ''
    const meta = [KIND_LABEL[item.kind as ItemKind], when, item.org].filter(Boolean).join('　')
    return { item, hits, meta, summary: withSummary && item.summary ? item.summary : '' }
  })
  const html = rows
    .map(
      (r) => `<div style="padding:14px 0;border-top:1px solid #e3f0f7">
<div style="font-size:12px;color:#5d7b8c">${escapeHtml(r.meta)}</div>
<a href="${escapeHtml(r.item.url)}" style="display:block;font-size:15px;font-weight:700;color:#0f6fa0;margin:4px 0;text-decoration:none">${escapeHtml(r.item.title)}</a>
${r.summary ? `<p style="font-size:14px;line-height:1.7;margin:6px 0;color:#24465a">${escapeHtml(r.summary)}</p>` : ''}
<div style="font-size:12px;color:#2a86b8">一致：${r.hits.map(escapeHtml).join('、')}</div></div>`,
    )
    .join('')
  const text = rows
    .map((r) => `■ ${r.item.title}\n${r.meta}\n${r.summary ? r.summary + '\n' : ''}一致：${r.hits.join('、')}\n${r.item.url}`)
    .join('\n\n')
  const foot = `要約はAIが作成したもので、誤りを含むことがあります。期限・内容は必ずe-Govの原文でご確認ください。<br><a href="${siteUrl}/dashboard" style="color:#2a86b8">キーワードを変更</a>　<a href="${unsubUrl}" style="color:#2a86b8">配信を停止</a>`
  return {
    subject: `【${siteName}】キーワードに一致したパブコメ ${matches.length}件`,
    html: mailLayout(`一致した案件が${matches.length}件あります`, html, siteName, foot),
    text: `${text}\n\n---\n要約はAIが作成したもので、誤りを含むことがあります。期限・内容は必ずe-Govの原文でご確認ください。\nキーワードの変更：${siteUrl}/dashboard\n配信の停止：${unsubUrl}`,
  }
}

/** 毎朝7時（JST）に実行。有料は毎日、無料は月曜だけ送る */
export async function sendDigests(ctx: JobCtx, now = new Date()) {
  const monday = jstDay(now) === 1
  const recent = await ctx.db.select().from(schema.items).where(gt(schema.items.fetchedAt, new Date(now.getTime() - 8 * DAY)))
  const targets = await ctx.db
    .select({ watch: schema.watches, user: schema.users })
    .from(schema.watches)
    .innerJoin(schema.users, eq(schema.users.id, schema.watches.userId))
    .where(and(eq(schema.watches.emailEnabled, true)))
  let sent = 0
  let summarized = 0
  for (const { watch, user } of targets) {
    const paid = isPaid(user)
    if (!paid && !monday) continue
    if (!watch.keywords.length) continue
    const since = watch.lastSentAt ?? new Date(now.getTime() - 7 * DAY)
    const matches = selectMatches(recent, watch, since).slice(0, 30)
    if (matches.length) {
      if (paid) {
        for (const m of matches) {
          // 1回の実行で作る要約は最大20件（費用と実行時間の上限）
          if (m.item.summary === null && summarized < 20) {
            m.item.summary = await summarizeItem(ctx, m.item)
            summarized++
          }
        }
      }
      const unsub = `${ctx.cfg.siteUrl}/unsubscribe?u=${user.id}&t=${await unsubscribeToken(ctx.cfg.secret, user.id)}`
      const mail = digestMail(SITE.name, ctx.cfg.siteUrl, matches, paid, unsub)
      try {
        await sendMailWith(ctx.cfg, { to: user.email, ...mail, headers: { 'List-Unsubscribe': `<${unsub}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } })
        sent++
      } catch (e) {
        console.error('[digest] send failed', user.id, e)
        continue
      }
    }
    await ctx.db.update(schema.watches).set({ lastSentAt: now }).where(eq(schema.watches.userId, user.id))
  }
  return { users: targets.length, sent, summarized }
}
