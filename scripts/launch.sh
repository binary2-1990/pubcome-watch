#!/usr/bin/env bash
# 本番公開を1コマンドで行う（何度実行しても大丈夫。済んだ手順は飛ばす）
#
#   cp .launch.env.example .launch.env   # 値を入れる（このファイルはgitに入らない）
#   ./scripts/launch.sh
#
# やること：Cloudflareログイン確認 → D1作成 → Stripeの商品・価格・Webhook作成
#           → wrangler.jsonc の公開設定を書き換え → デプロイ（DBマイグレーション込み）→ 秘密の値を登録
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f .launch.env ] || { echo ".launch.env がありません。.launch.env.example をコピーして値を入れてください"; exit 1; }
set -a; . ./.launch.env; set +a
: "${SITE_URL:?SITE_URL を入れてください}" "${STRIPE_SECRET_KEY:?}" "${ANTHROPIC_API_KEY:?}" "${RESEND_API_KEY:?}" "${MAIL_FROM:?}" "${SELLER_EMAIL:?}"
SITE_URL="${SITE_URL%/}"
NAME=$(node -p "require('./package.json').name")
SERVICE=$(node -e "const s=require('fs').readFileSync('shared/site.ts','utf8');console.log(s.match(/name: '([^']+)'/)[1])")
PRICE_M=$(node -e "const s=require('fs').readFileSync('shared/site.ts','utf8');console.log(s.match(/priceMonthly: (\d+)/)[1])")
PRICE_Y=$(node -e "const s=require('fs').readFileSync('shared/site.ts','utf8');console.log(s.match(/priceYearly: (\d+)/)[1])")
STATE=.launch.state; touch "$STATE"
get() { grep "^$1=" "$STATE" | cut -d= -f2- || true; }
put() { grep -v "^$1=" "$STATE" > "$STATE.tmp" || true; echo "$1=$2" >> "$STATE.tmp"; mv "$STATE.tmp" "$STATE"; }
json() { node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{const j=JSON.parse(d);if(j.error){console.error(j.error.message);process.exit(1)}console.log($1)})"; }
stripe() { curl -sS -u "$STRIPE_SECRET_KEY:" "https://api.stripe.com/v1/$1" "${@:2}"; }
setvar() { node -e "const fs=require('fs');let s=fs.readFileSync('wrangler.jsonc','utf8');s=s.replace(new RegExp('(\"'+process.argv[1]+'\": )\"[^\"]*\"'),(m,a)=>a+JSON.stringify(process.argv[2]));fs.writeFileSync('wrangler.jsonc',s)" "$1" "$2"; }

echo "== $SERVICE ($NAME) を $SITE_URL に公開します"
npx wrangler whoami >/dev/null 2>&1 || npx wrangler login
[ -d node_modules ] || npm install

echo "== D1"
if grep -q '00000000-0000-0000-0000-000000000000' wrangler.jsonc; then
  ID=$(npx wrangler d1 create "$NAME" 2>&1 | grep -oE '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}' | head -1 || true)
  [ -n "$ID" ] || ID=$(npx wrangler d1 info "$NAME" --json | json "j.uuid")
  sed -i.bak "s/00000000-0000-0000-0000-000000000000/$ID/" wrangler.jsonc && rm -f wrangler.jsonc.bak
fi

echo "== Stripe（商品・価格・Webhook）"
MODE=${STRIPE_SECRET_KEY:3:4}  # test / live
if [ "$(get STRIPE_MODE)" != "$MODE" ]; then put PRICE_MONTH ""; put PRICE_YEAR ""; put WEBHOOK_SECRET ""; put STRIPE_MODE "$MODE"; fi
if [ -z "$(get PRICE_MONTH)" ]; then
  PROD=$(stripe products -d "name=$SERVICE" -d "metadata[service]=$NAME" | json "j.id")
  put PRICE_MONTH "$(stripe prices -d product="$PROD" -d currency=jpy -d unit_amount="$PRICE_M" -d "recurring[interval]=month" | json "j.id")"
  put PRICE_YEAR "$(stripe prices -d product="$PROD" -d currency=jpy -d unit_amount="$PRICE_Y" -d "recurring[interval]=year" | json "j.id")"
fi
if [ -z "$(get WEBHOOK_SECRET)" ]; then
  put WEBHOOK_SECRET "$(stripe webhook_endpoints -d url="$SITE_URL/api/billing/webhook" \
    -d "enabled_events[]=customer.subscription.created" -d "enabled_events[]=customer.subscription.updated" -d "enabled_events[]=customer.subscription.deleted" | json "j.secret")"
fi

echo "== 公開設定（wrangler.jsonc）"
setvar NUXT_PUBLIC_SITE_URL "$SITE_URL"
setvar NUXT_PUBLIC_SELLER_EMAIL "$SELLER_EMAIL"
setvar NUXT_STRIPE_PRICE_ID "$(get PRICE_MONTH)"
setvar NUXT_STRIPE_PRICE_ID_YEARLY "$(get PRICE_YEAR)"
setvar NUXT_MAIL_FROM "$MAIL_FROM"
# 独自ドメイン（例 https://menu.example.jp）なら Workers のカスタムドメインに登録する
HOST=$(node -p "new URL('$SITE_URL').host")
if [[ "$HOST" != *.workers.dev ]] && ! grep -q '"routes"' wrangler.jsonc; then
  node -e "const fs=require('fs');let s=fs.readFileSync('wrangler.jsonc','utf8');s=s.replace('\"vars\":','\"routes\": [{ \"pattern\": \"$HOST\", \"custom_domain\": true }],\n  \"vars\":');fs.writeFileSync('wrangler.jsonc',s)"
fi

echo "== デプロイ"
npm run deploy

echo "== 秘密の値"
[ -n "$(get SESSION_PASSWORD)" ] || put SESSION_PASSWORD "$(openssl rand -hex 32)"
[ -n "$(get CRON_SECRET)" ] || put CRON_SECRET "$(openssl rand -hex 24)"
node -e "console.log(JSON.stringify({
  NUXT_SESSION_PASSWORD: process.argv[1], NUXT_CRON_SECRET: process.argv[2], NUXT_STRIPE_WEBHOOK_SECRET: process.argv[3],
  NUXT_STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY, NUXT_ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY, NUXT_RESEND_API_KEY: process.env.RESEND_API_KEY }))" \
  "$(get SESSION_PASSWORD)" "$(get CRON_SECRET)" "$(get WEBHOOK_SECRET)" | npx wrangler secret bulk

echo
echo "完了：$SITE_URL"
echo "確認：トップ表示 → メールでログイン → 有料プラン申し込み（Stripeのテストキーなら 4242 4242 4242 4242）"
echo "wrangler.jsonc が書き換わっています。git commit しておいてください（.launch.env と .launch.state はコミットしない）"
