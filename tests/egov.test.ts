import { describe, expect, it } from 'vitest'
import { matchKeywords, parseDescription, parseFeed } from '../shared/egov'

const XML = `<?xml version="1.0" encoding="UTF-8"?>
<rdf:RDF xmlns="http://purl.org/rss/1.0/" xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns:dc="http://purl.org/dc/elements/1.1/">
<channel rdf:about="https://public-comment.e-gov.go.jp/"><title>意見募集案件</title><link>https://public-comment.e-gov.go.jp/</link><description>x</description>
<items><rdf:Seq><rdf:li rdf:resource="https://public-comment.e-gov.go.jp/servlet/Public?CLASSNAME=PCMMSTDETAIL&amp;id=665261201&amp;Mode=0"/></rdf:Seq></items></channel>
<item rdf:about="https://public-comment.e-gov.go.jp/servlet/Public?CLASSNAME=PCMMSTDETAIL&amp;id=665261201&amp;Mode=0">
<title>通訳案内士法施行規則の一部を改正する省令案に関する意見募集について</title>
<link>https://public-comment.e-gov.go.jp/servlet/Public?CLASSNAME=PCMMSTDETAIL&amp;id=665261201&amp;Mode=0</link>
<description>案の公示日：2026/12/05&lt;br/&gt;受付締切日時：2027/01/03 23:59&lt;br/&gt;カテゴリー：観光&lt;br/&gt;問合せ先：観光庁国際観光部国際観光課</description>
<dc:date>2026-12-04T15:00:Z</dc:date>
</item>
</rdf:RDF>`

describe('e-Gov RSS', () => {
  it('RDFの項目を取り出す', () => {
    const [it] = parseFeed(XML, 'open')
    expect(it).toMatchObject({
      id: '665261201',
      kind: 'open',
      category: '観光',
      org: '観光庁国際観光部国際観光課',
      noticeDate: '2026-12-05',
      deadline: '2027-01-03 23:59',
    })
    expect(it!.title).toContain('通訳案内士法')
  })
  it('description を分解する', () => {
    expect(parseDescription('A：1<br/>B: 2')).toEqual({ A: '1', B: '2' })
  })
  it('キーワード一致は全角半角・大小文字を無視', () => {
    expect(matchKeywords({ title: 'ＡＩ事業者ガイドライン案', category: '情報通信', org: '' }, ['ai', '観光'])).toEqual(['ai'])
  })
})

describe('配信の選び方', async () => {
  const { cleanKeywords } = await import('../shared/egov')
  it('キーワードは重複・空白を除き、上限で切る', () => {
    expect(cleanKeywords([' 食品 ', '食品', 'ＡＩ', 'ai', '', '旅館業'], 2)).toEqual(['食品', 'ＡＩ'])
  })
})
