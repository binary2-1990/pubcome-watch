/** e-Gov パブリック・コメントのRSS（RSS 1.0 / RDF） */
export const FEEDS = {
  open: 'https://public-comment.e-gov.go.jp/rss/pcm_list.xml',
  result: 'https://public-comment.e-gov.go.jp/rss/pcm_result.xml',
} as const
export type ItemKind = keyof typeof FEEDS
export const KIND_LABEL: Record<ItemKind, string> = { open: '意見募集', result: '結果公示' }

export interface FeedItem {
  id: string
  kind: ItemKind
  title: string
  url: string
  category: string
  org: string
  noticeDate: string | null
  deadline: string | null
}

// Workers無料プランのCPU時間（10ms）に収まるよう、XMLパーサーを使わず正規表現で読む
const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }
const decode = (s: string) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e: string) =>
      e[0] === '#' ? String.fromCodePoint(e[1]?.toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : (ENTITIES[e] ?? m),
    )
    .trim()
const tag = (block: string, name: string) => {
  const m = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`))
  return m ? decode(m[1]!) : ''
}
const pad = (x: string) => x.padStart(2, '0')
const ymd = (s: string | undefined) => {
  const m = s?.match(/(\d{4})[/-](\d{1,2})[/-](\d{1,2})/)
  return m ? `${m[1]}-${pad(m[2]!)}-${pad(m[3]!)}` : null
}
const ymdhm = (s: string | undefined) => {
  const d = ymd(s)
  if (!d) return null
  const t = s!.match(/(\d{1,2}):(\d{2})/)
  return t ? `${d} ${pad(t[1]!)}:${t[2]}` : d
}

/** description の「ラベル：値」行を辞書にする */
export function parseDescription(desc: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const line of desc.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').split('\n')) {
    const m = line.match(/^\s*([^：:]+)[：:]\s*(.*)$/)
    if (m) out[m[1]!.trim()] = m[2]!.trim()
  }
  return out
}

export function parseFeed(xml: string, kind: ItemKind): FeedItem[] {
  const items: FeedItem[] = []
  for (const [, attrs, body] of xml.matchAll(/<item(\s[^>]*)?>([\s\S]*?)<\/item>/g)) {
    const about = decode(attrs?.match(/rdf:about="([^"]*)"/)?.[1] ?? '')
    const url = tag(body!, 'link') || about
    const id = url.match(/[?&]id=(\d+)/)?.[1] ?? url.match(/\/(\d{6,})/)?.[1]
    const title = tag(body!, 'title')
    if (!id || !title) continue
    const d = parseDescription(tag(body!, 'description'))
    const pick = (...keys: string[]) => keys.map((k) => Object.entries(d).find(([key]) => key.includes(k))?.[1]).find(Boolean)
    items.push({
      id,
      kind,
      title,
      url,
      category: pick('カテゴリー', 'カテゴリ') ?? '',
      org: pick('問合せ先', '所管', '担当') ?? '',
      noticeDate: ymd(pick('公示日', '公示') ?? tag(body!, 'dc:date')),
      deadline: ymdhm(pick('締切')),
    })
  }
  return items
}

/** キーワード一致（大文字小文字・全角半角の違いを吸収） */
export const normalize = (s: string) => s.normalize('NFKC').toLowerCase()
export function matchKeywords(item: Pick<FeedItem, 'title' | 'category' | 'org'>, keywords: string[]): string[] {
  const hay = normalize(`${item.title} ${item.category} ${item.org}`)
  return keywords.filter((k) => k.trim() && hay.includes(normalize(k.trim())))
}

/** キーワード入力の整形（重複・空・長すぎるものを除く） */
export function cleanKeywords(raw: string[], max: number) {
  const seen = new Set<string>()
  const out: string[] = []
  for (const k of raw.map((s) => s.trim().slice(0, 30)).filter(Boolean)) {
    const n = normalize(k)
    if (seen.has(n)) continue
    seen.add(n)
    out.push(k)
  }
  return out.slice(0, max)
}
