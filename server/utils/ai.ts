import Anthropic from '@anthropic-ai/sdk'
import type { H3Event } from 'h3'

export const MODEL = 'claude-opus-5-5'
/** 安全分類で断られたときはサーバー側で別モデルに自動フォールバック */
export const FALLBACK = { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const }

export function useAnthropic(event?: H3Event, key?: string) {
  const apiKey = key ?? useRuntimeConfig(event).anthropicApiKey
  if (!apiKey) throw createError({ statusCode: 503, message: 'AIの設定がまだです（ANTHROPIC_API_KEY）' })
  return new Anthropic({ apiKey })
}

export async function callAi<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) {
      throw createError({ statusCode: 503, message: 'AIが混み合っています。少し待ってから再度お試しください。' })
    }
    if (e instanceof Anthropic.BadRequestError) {
      console.error('[ai] bad request', e.message)
      throw createError({ statusCode: 400, message: '入力を読み取れませんでした。内容を短くするか、別の画像でお試しください。' })
    }
    if (e instanceof Anthropic.APIError || e instanceof Anthropic.AnthropicError) {
      console.error('[ai]', e)
      throw createError({ statusCode: 502, message: 'AIの処理に失敗しました。時間をおいて再度お試しください。' })
    }
    throw e
  }
}
