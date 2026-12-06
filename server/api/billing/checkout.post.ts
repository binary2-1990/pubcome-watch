import { eq } from 'drizzle-orm'
import { z } from 'zod'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const config = useRuntimeConfig(event)
  const { interval } = await readValidatedBody(event, (b) => z.object({ interval: z.enum(['month', 'year']).default('month') }).parse(b ?? {}))
  const price = interval === 'year' && config.stripePriceIdYearly ? config.stripePriceIdYearly : config.stripePriceId
  const stripe = useStripe(event)
  let customerId = user.stripeCustomerId
  if (!customerId) {
    const customer = await stripe.customers.create({ email: user.email, metadata: { userId: user.id } })
    customerId = customer.id
    await useDb(event).update(schema.users).set({ stripeCustomerId: customerId }).where(eq(schema.users.id, user.id))
  }
  const base = config.public.siteUrl.replace(/\/$/, '')
  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    customer: customerId,
    line_items: [{ price, quantity: 1 }],
    client_reference_id: user.id,
    locale: 'ja',
    success_url: `${base}/dashboard?billing=success`,
    cancel_url: `${base}/dashboard?billing=cancel`,
  })
  return { url: session.url }
})
