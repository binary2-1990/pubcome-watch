import Stripe from 'stripe'
import type { H3Event } from 'h3'

/** Workers向け：fetchベースのHTTPクライアントを使う */
export function useStripe(event: H3Event) {
  const key = useRuntimeConfig(event).stripeSecretKey
  if (!key) throw createError({ statusCode: 503, message: '決済はまだ準備中です' })
  return new Stripe(key, { httpClient: Stripe.createFetchHttpClient() })
}
