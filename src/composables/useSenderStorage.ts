import { StorageSerializers, useLocalStorage } from '@vueuse/core'
import { computed } from 'vue'

import { STORAGE_KEY_SENDER_VCARD } from '@/constants'
import { parseVCards } from '@/lib/vcard'

import type { Contact } from '@/types/Contact'

/** vCard のテキストから差出人を読む。読めなければ null */
export const parseSender = (text: string | null): Contact | null =>
  text ? (parseVCards(text)[0] ?? null) : null

/**
 * 差出人を localStorage に保存・復元する。
 * 読み込んだあとの Contact ではなく vCard の元のテキストを保存し、復元のたびに parseVCards で読み直す。
 * Contact の型が変わっても古いデータで壊れず、保存値の型チェックも parseVCards が兼ねる。
 * senderVCard に null を入れると localStorage から削除される。
 */
export const useSenderStorage = (onError: (error: unknown) => void) => {
  const senderVCard = useLocalStorage<string | null>(STORAGE_KEY_SENDER_VCARD, null, {
    serializer: StorageSerializers.string,
    onError,
  })
  const sender = computed(() => parseSender(senderVCard.value))
  return { senderVCard, sender }
}
