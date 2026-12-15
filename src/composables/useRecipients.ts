import { useEventListener } from '@vueuse/core'
import { computed, ref } from 'vue'

import { appendRecipients } from '@/lib/recipient'

import type { Contact } from '@/types/Contact'
import type { RecipientEntry } from '@/types/Recipient'

/**
 * 宛先の一覧と、プレビューに表示している宛先を持つ。
 * 宛先は他人の個人情報のためブラウザに保存しない。その代わり、読み込んである間は
 * ページを離れる前に確認を出し、うっかり再読み込みして読み込み直しになるのを防ぐ。
 */
export const useRecipients = () => {
  const recipients = ref<RecipientEntry[]>([])
  /** プレビューに表示している宛先の id */
  const currentId = ref<number | null>(null)
  const current = computed(() => recipients.value.find((r) => r.id === currentId.value) ?? null)

  /** 連絡先を一覧に追加する。プレビュー中の宛先がなければ先頭を表示する */
  const add = (contacts: Contact[]): { added: number; duplicated: number } => {
    const result = appendRecipients(recipients.value, contacts)
    recipients.value = result.recipients
    if (current.value === null) currentId.value = result.recipients[0]?.id ?? null
    return { added: result.added, duplicated: result.duplicated }
  }

  const clear = (): void => {
    recipients.value = []
    currentId.value = null
  }

  useEventListener(window, 'beforeunload', (event) => {
    if (recipients.value.length > 0) event.preventDefault()
  })

  return { recipients, currentId, current, add, clear }
}
