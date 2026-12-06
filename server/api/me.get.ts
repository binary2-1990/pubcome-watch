export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  return { email: user.email, paid: isPaid(user), subscriptionStatus: user.subscriptionStatus, usage: usageOf(user) }
})
