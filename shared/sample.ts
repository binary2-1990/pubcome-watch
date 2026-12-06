import type { FeedItem } from './egov'

/**
 * 開発環境と画面確認だけで使う架空のサンプル（実在の案件ではない）。
 * 本番ではe-GovのRSSから取得したデータだけを表示する。
 */
export const SAMPLE_ITEMS: FeedItem[] = [
  { id: '900000001', kind: 'open', title: '（サンプル）旅館業法施行規則の一部を改正する省令案に関する意見募集について', url: 'https://public-comment.e-gov.go.jp/', category: '生活衛生', org: '厚生労働省 健康・生活衛生局', noticeDate: '2026-12-01', deadline: '2026-12-31 23:59' },
  { id: '900000002', kind: 'open', title: '（サンプル）食品表示基準の一部改正案に関する意見募集', url: 'https://public-comment.e-gov.go.jp/', category: '食品', org: '消費者庁 食品表示課', noticeDate: '2026-12-02', deadline: '2027-01-05 23:59' },
  { id: '900000003', kind: 'open', title: '（サンプル）AI事業者向けガイドライン改定案に対する意見募集', url: 'https://public-comment.e-gov.go.jp/', category: '情報通信', org: '経済産業省 商務情報政策局', noticeDate: '2026-12-03', deadline: '2027-01-02 17:00' },
  { id: '900000004', kind: 'result', title: '（サンプル）職業安定法施行規則の一部を改正する省令案に関する意見募集の結果について', url: 'https://public-comment.e-gov.go.jp/', category: '雇用', org: '厚生労働省 職業安定局', noticeDate: '2026-12-04', deadline: null },
  { id: '900000005', kind: 'open', title: '（サンプル）道路運送車両の保安基準の細目を定める告示の一部改正案', url: 'https://public-comment.e-gov.go.jp/', category: '交通', org: '国土交通省 物流・自動車局', noticeDate: '2026-12-04', deadline: '2027-01-04 23:59' },
  { id: '900000006', kind: 'open', title: '（サンプル）個人情報の保護に関する法律施行規則の一部を改正する規則案', url: 'https://public-comment.e-gov.go.jp/', category: '情報通信', org: '個人情報保護委員会事務局', noticeDate: '2026-12-05', deadline: '2027-01-06 23:59' },
  { id: '900000007', kind: 'result', title: '（サンプル）あん摩マッサージ指圧師、はり師、きゅう師等に関する広告ガイドライン改定の結果', url: 'https://public-comment.e-gov.go.jp/', category: '医療', org: '厚生労働省 医政局', noticeDate: '2026-12-05', deadline: null },
  { id: '900000008', kind: 'open', title: '（サンプル）住宅宿泊事業法施行要領（ガイドライン）の改正案に関する意見募集', url: 'https://public-comment.e-gov.go.jp/', category: '観光', org: '観光庁 観光産業課', noticeDate: '2026-12-05', deadline: '2027-01-05 23:59' },
]
