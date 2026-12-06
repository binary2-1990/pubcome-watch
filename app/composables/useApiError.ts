/** $fetch のエラーから表示用メッセージを取り出す */
export function apiError(e: unknown): string {
  const err = e as { data?: { message?: string }; statusMessage?: string; message?: string }
  return err?.data?.message || err?.statusMessage || err?.message || 'エラーが発生しました'
}
