import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core'

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  stripeCustomerId: text('stripe_customer_id').unique(),
  subscriptionId: text('subscription_id'),
  subscriptionStatus: text('subscription_status'),
  /** 利用回数カウント（YYYY-MM 単位でリセット） */
  usageMonth: text('usage_month'),
  usageCount: integer('usage_count').notNull().default(0),
})

/** メールのログインリンク。トークンはSHA-256で保存し、15分・1回限り */
export const loginTokens = sqliteTable(
  'login_tokens',
  {
    tokenHash: text('token_hash').primaryKey(),
    email: text('email').notNull(),
    expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
  },
  (t) => [index('login_tokens_email').on(t.email)],
)

export type User = typeof users.$inferSelect

/** e-Gov パブリック・コメントの案件（RSSから取得） */
export const items = sqliteTable(
  'items',
  {
    id: text('id').primaryKey(), // e-Gov の案件番号
    kind: text('kind').notNull(), // 'open'=意見募集中 / 'result'=結果公示
    title: text('title').notNull(),
    url: text('url').notNull(),
    category: text('category').notNull().default(''),
    org: text('org').notNull().default(''),
    noticeDate: text('notice_date'), // YYYY-MM-DD
    deadline: text('deadline'), // YYYY-MM-DD HH:mm
    fetchedAt: integer('fetched_at', { mode: 'timestamp' }).notNull(),
    /** AI要約（キーワードに一致した案件だけ、初回に1度だけ作る） */
    summary: text('summary'),
  },
  (t) => [index('items_fetched').on(t.fetchedAt)],
)

/** 配信設定（ユーザーごと） */
export const watches = sqliteTable('watches', {
  userId: text('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  keywords: text('keywords', { mode: 'json' }).$type<string[]>().notNull().default([]),
  includeResults: integer('include_results', { mode: 'boolean' }).notNull().default(true),
  emailEnabled: integer('email_enabled', { mode: 'boolean' }).notNull().default(true),
  /** 最後にメールに含めた案件の取得時刻（これより新しいものを次回送る） */
  lastSentAt: integer('last_sent_at', { mode: 'timestamp' }),
})
