export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  if (!user.stripeCustomerId) throw createError({ statusCode: 400, message: 'まだ契約がありません' })
  const session = await useStripe(event).billingPortal.sessions.create({
    customer: user.stripeCustomerId,
    return_url: `${useRuntimeConfig(event).public.siteUrl.replace(/\/$/, '')}/dashboard`,
  })
  return { url: session.url }
})
