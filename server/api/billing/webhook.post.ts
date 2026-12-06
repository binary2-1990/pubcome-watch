import { eq } from 'drizzle-orm'
import Stripe from 'stripe'

export default defineEventHandler(async (event) => {
  const stripe = useStripe(event)
  const signature = getHeader(event, 'stripe-signature')
  const raw = await readRawBody(event)
  if (!signature || !raw) throw createError({ statusCode: 400 })
  let evt: Stripe.Event
  try {
    // Workers では非同期版＋SubtleCrypto で検証する
    evt = await stripe.webhooks.constructEventAsync(
      raw,
      signature,
      useRuntimeConfig(event).stripeWebhookSecret,
      undefined,
      Stripe.createSubtleCryptoProvider(),
    )
  } catch {
    throw createError({ statusCode: 400, message: 'Invalid signature' })
  }
  switch (evt.type) {
    case 'customer.subscription.created':
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted': {
      const sub = evt.data.object
      const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer.id
      await useDb(event)
        .update(schema.users)
        .set({ subscriptionId: sub.id, subscriptionStatus: sub.status })
        .where(eq(schema.users.stripeCustomerId, customerId))
      break
    }
  }
  return { received: true }
})
