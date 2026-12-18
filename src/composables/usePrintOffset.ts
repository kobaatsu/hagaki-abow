import { useLocalStorage } from '@vueuse/core'
import { computed } from 'vue'

import { STORAGE_KEY_PRINT_OFFSET } from '@/constants'
import { normalizeOffsetValue, toPrintOffset, ZERO_OFFSET } from '@/lib/printing'

import type { PrintOffset } from '@/types/Print'

/** JSON として読めなければ undefined (toPrintOffset で調整なしになる) */
const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

/**
 * 印刷位置の調整値 (mm) を localStorage に保存・復元する。
 * 調整値はプリンタに対するもので、宛先や差出人の個人情報は含まない。
 * 保存値が壊れていても、範囲外でも、読むときに調整なし・範囲内に直す。
 */
export const usePrintOffset = (onError: (error: unknown) => void) => {
  const stored = useLocalStorage<PrintOffset>(
    STORAGE_KEY_PRINT_OFFSET,
    { ...ZERO_OFFSET },
    {
      serializer: {
        read: (text) => toPrintOffset(parseJson(text)),
        write: (value) => JSON.stringify(value),
      },
      // 調整していなければ保存しない
      writeDefaults: false,
      onError,
    },
  )

  const offset = computed<PrintOffset>({
    get: () => stored.value,
    set: (value) => {
      stored.value = { x: normalizeOffsetValue(value.x), y: normalizeOffsetValue(value.y) }
    },
  })

  return { offset }
}
