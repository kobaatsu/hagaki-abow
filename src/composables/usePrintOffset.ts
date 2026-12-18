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
  // 調整していない (保存がない・調整なしに戻した) ときは null にして、保存キーを消す
  const stored = useLocalStorage<PrintOffset | null>(STORAGE_KEY_PRINT_OFFSET, null, {
    serializer: {
      read: (text) => toPrintOffset(parseJson(text)),
      write: (value) => JSON.stringify(value),
    },
    onError,
  })

  const offset = computed<PrintOffset>({
    get: () => stored.value ?? ZERO_OFFSET,
    set: (value) => {
      const next = { x: normalizeOffsetValue(value.x), y: normalizeOffsetValue(value.y) }
      stored.value = next.x === 0 && next.y === 0 ? null : next
    },
  })

  return { offset }
}
