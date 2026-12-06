/** サービスごとに変える設定はここに集約する */
export const SITE = {
  /** 計測・識別用のID（リポジトリ名と同じ） */
  id: 'pubcome-watch',
  name: 'パブコメウォッチ',
  shortName: 'パブコメウォッチ',
  description: '業界のキーワードを登録しておくと、e-Govに出たパブリックコメント（意見募集・結果公示）のうち関係するものだけを、AIの要約つきでメールします。規制の変化を見落とさないために。',
  priceMonthly: 980,
  priceYearly: 9800,
  /** 利用回数の考え方は使わない（課金機能の共通部品のために残す） */
  limits: { free: 0, paid: 0 },
  plans: {
    free: { keywords: 3, frequency: '毎週月曜', summary: false },
    paid: { keywords: 30, frequency: '毎朝（該当があった日）', summary: true },
  },
  serviceSummary:
    '本サービスは、e-Govパブリック・コメントで公開される意見募集案件・結果公示案件の情報を自動で取得し、利用者が登録したキーワードに一致するものを電子メール等で通知するとともに、AIによる要約を提供するものです。',
  disclaimer:
    '通知する情報は公開情報を自動取得したものであり、取得の遅れや漏れが生じる場合があります。AIによる要約には誤りが含まれる可能性があります。意見提出の期限や内容は、必ずe-Govの原文でご確認ください。',
  extraTokushoho: [['データ出典', 'e-Govパブリック・コメント（デジタル庁）']] as [string, string][],
  dataHandling: '登録されたキーワードと配信設定を保存します。',
} as const

export const yen = (n: number) => `${n.toLocaleString('ja-JP')}円`
export const priceLabel = `月額${yen(SITE.priceMonthly)}（税込）／年額${yen(SITE.priceYearly)}（税込）`
