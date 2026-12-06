/** GA4へイベント送信（未設定なら何もしない）。イベント名は全サービス共通 */
export function track(event: 'cta_click' | 'demo_use' | 'sign_up_start' | 'login' | 'begin_checkout' | 'feature_use', params: Record<string, unknown> = {}) {
  if (import.meta.server || !window.gtag) return
  window.gtag('event', event, { service_name: useRuntimeConfig().public.serviceId, ...params })
}
