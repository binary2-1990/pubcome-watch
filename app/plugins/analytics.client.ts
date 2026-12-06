/**
 * Google Analytics 4。NUXT_PUBLIC_GA_ID（G-XXXX）が設定されているときだけ読み込む。
 * どのサービスに興味が集まるかを比べるため、全サービス共通のイベント名で送る。
 */
declare global {
  interface Window { dataLayer: unknown[]; gtag?: (...args: unknown[]) => void }
}
export default defineNuxtPlugin(() => {
  const id = useRuntimeConfig().public.gaId
  if (!id) return
  window.dataLayer = window.dataLayer || []
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer.push(arguments)
  }
  window.gtag('js', new Date())
  window.gtag('config', id, { service_name: useRuntimeConfig().public.serviceId })
  useHead({ script: [{ src: `https://www.googletagmanager.com/gtag/js?id=${id}`, async: true }] })
  // data-track="cta_hero" のような属性を付けた要素のクリックを自動送信
  document.addEventListener('click', (e) => {
    const el = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-track]')
    if (el) track('cta_click', { cta: el.dataset.track })
  })
})
