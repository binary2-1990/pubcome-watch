import { eq } from 'drizzle-orm'
import { SITE } from '~~/shared/site'
import { z } from 'zod'
import { cleanKeywords } from '~~/shared/egov'

const Body = z.object({
  keywords: z.array(z.string().max(100)).max(100),
  includeResults: z.boolean(),
  emailEnabled: z.boolean(),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const body = await readValidatedBody(event, Body.parse)
  const plan = planOf(user)
  const keywords = cleanKeywords(body.keywords, 1000)
  if (keywords.length > plan.keywords) {
    throw createError({
      statusCode: 402,
      message: isPaid(user) ? `キーワードは${plan.keywords}個までです。` : `無料プランのキーワードは${plan.keywords}個までです。有料プランなら${SITE.plans.paid.keywords}個まで登録できます。`,
    })
  }
  await watchOf(event, user)
  await useDb(event)
    .update(schema.watches)
    .set({ keywords, includeResults: body.includeResults, emailEnabled: body.emailEnabled })
    .where(eq(schema.watches.userId, user.id))
  return { ok: true, keywords }
})
