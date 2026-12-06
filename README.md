# パブコメウォッチ（pubcome-watch）

業界のキーワードを登録しておくと、e-Govパブリック・コメントに出た意見募集・結果公示のうち一致するものだけをメールで届けるサービス。有料プランはAIの3文要約つき。運営は binary2。

- 料金：無料（キーワード3個・毎週月曜の朝）／有料 月額980円・年額9,800円（キーワード30個・毎朝、該当があった日だけ・AI要約つき）
- データ：e-GovのRSS（`pcm_list.xml` 意見募集中、`pcm_result.xml` 結果公示）を3時間ごとに取得して D1 に保存（180日で削除）
- 配信：毎朝7時（JST）。前回送ってから新しく取得した案件のうち、件名・カテゴリー・問合せ先に一致したもの（全角半角・大小文字は無視）。1通30件まで
- AI要約は案件ごとに1回だけ作って全員で共有（1回の実行で最大20件）。キーワードの一致した案件だけなので、利用者が増えても費用はほぼ増えない
- メール下部のリンクでワンクリック配信停止（`List-Unsubscribe` ヘッダーつき）
- LPの「キーワードで試す」は保存済みの案件を検索するだけ（AIは使わない）

## 選んだ理由

- 完全に自動で回る。人手の作業は問い合わせ対応だけ
- 省令・告示・ガイドラインの改正案は原則30日以上の意見募集を経る（行政手続法 第39条）が、業界団体の事務局・士業・総務/法務担当は e-Gov を手作業で見ている
- 公開データを使うので仕入れ費用がなく、利用者が増えても原価がほぼ増えない

## Cron（定期実行）

`wrangler.jsonc` の `triggers.crons` と `nuxt.config.ts` の `nitro.scheduledTasks` は同じ式にしています（UTC）。

| 式 | タスク | 内容 |
|---|---|---|
| `0 */3 * * *` | `pubcome:fetch` | RSSを取得して新しい案件を保存 |
| `0 22 * * *` | `pubcome:digest` | 取得してから配信（JST 7:00。無料プランは月曜だけ） |

手動実行：`curl -X POST -H "Authorization: Bearer $NUXT_CRON_SECRET" "https://<ドメイン>/api/cron/run?job=fetch"`（`job=digest` も可）

開発環境はクラウドからe-Govに届かないことがあるので、`POST /api/cron/run?job=seed` で架空のサンプル案件（件名に「サンプル」と明記）を入れて画面を確認できます。本番では使えません。

注意：Workers 無料プランは1回の実行のCPU時間が10msまでです。RSSは正規表現で軽く読むようにしていますが、エラーが続くようなら Workers Paid（月5ドル）を検討してください。Resend 無料枠は1日100通までなので、有料ユーザーが100人を超えたら有料プランに切り替えます。

## 構成

- Nuxt 4（Vue）を Cloudflare Workers で動かす（`nitro preset: cloudflare_module`）
- DB は Cloudflare D1（SQLite）＋ Drizzle ORM。マイグレーションは `migrations/`
- ログインはメールのリンク（パスワードなし）。メール送信は Resend の HTTP API
- 決済は Stripe Checkout ＋ カスタマーポータル（解約・カード変更はStripe側の画面）
- AI は Claude API（`claude-opus-5-5`）。拒否時はサーバー側で自動フォールバック
- アクセス解析は GA4（`NUXT_PUBLIC_GA_ID` を入れたときだけ有効）。イベント：`cta_click`（`cta`=場所）、`demo_use`、`sign_up_start`、`login`、`begin_checkout`、`feature_use`。全サービス共通の名前で、`service_name` パラメータでサービスを区別

固定費は Cloudflare の無料枠（Workers 10万リクエスト/日、D1 5GB）と Resend の無料枠（月3,000通）で 0 円。かかるのは Claude API の従量課金と Stripe 手数料（3.6%）だけです。

## ローカルで動かす

```bash
npm install
cp .dev.vars.example .dev.vars   # NUXT_SESSION_PASSWORD だけは必ず32文字以上を入れる
npm run db:migrate                # ローカルD1にテーブル作成
npm run dev                       # http://localhost:3000
```

- メール設定（`NUXT_RESEND_API_KEY`）が空の間は、ログインリンクが画面に表示されます。
- Claude APIキー（`NUXT_ANTHROPIC_API_KEY`）が空の間は、開発用の簡易結果で画面を確認できます。
- テスト：`npm test`

## 本番公開（初回だけ）

いちばん早い方法：`cp .launch.env.example .launch.env` で値を入れて `./scripts/launch.sh`。D1作成、Stripeの商品・価格・Webhook作成、設定の書き換え、デプロイ、秘密の値の登録まで1回で行います（再実行しても安全。Stripeのキーをテスト用から本番用に替えて再実行すると、本番側に作り直します）。手作業でやる場合は以下。


1. Cloudflare にログイン：`npx wrangler login`
2. D1 を作成：`npx wrangler d1 create <wrangler.jsonc の database_name>` → 表示された `database_id` を `wrangler.jsonc` に貼る
3. シークレット登録（それぞれ聞かれた値を貼る）
   ```bash
   npx wrangler secret put NUXT_SESSION_PASSWORD
   npx wrangler secret put NUXT_ANTHROPIC_API_KEY
   npx wrangler secret put NUXT_STRIPE_SECRET_KEY
   npx wrangler secret put NUXT_STRIPE_WEBHOOK_SECRET
   npx wrangler secret put NUXT_RESEND_API_KEY
   ```
4. 公開する値は `wrangler.jsonc` の `vars` に書く（`NUXT_PUBLIC_SITE_URL`、`NUXT_PUBLIC_SELLER_EMAIL`、`NUXT_PUBLIC_GA_ID`、`NUXT_STRIPE_PRICE_ID`、`NUXT_STRIPE_PRICE_ID_YEARLY`、`NUXT_MAIL_FROM`）
5. `npm run deploy`（ビルド → D1マイグレーション → デプロイ）
6. Stripe：商品を作り、月額・年額の価格IDを4.に設定。Webhook の送信先を `https://<ドメイン>/api/billing/webhook`、イベントを `customer.subscription.created / updated / deleted` にする。カスタマーポータルを有効化
7. Resend：送信元ドメインを認証し、`NUXT_MAIL_FROM` をそのドメインのアドレスにする

2回目以降は `npm run deploy` だけです。

## 運用で必要なこと

- 基本はなし。問い合わせはメールで受けるだけ
- Claude API の利用額は Anthropic Console で上限を設定しておくと安心
- 利用回数の上限は `shared/site.ts` の `limits` で変更
