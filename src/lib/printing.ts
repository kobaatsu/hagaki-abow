/** 印刷前の確認項目、印刷ショートカットの判定、印刷位置の調整値の扱い。 */

import type { ChecklistItem, PrintJob, PrintOffset } from '@/types/Print'
import type { RecipientAtena } from '@/types/Recipient'

/** 印刷位置の調整で動かせる最大の幅 (mm)。上下左右それぞれ */
export const PRINT_OFFSET_LIMIT = 10

export const ZERO_OFFSET: PrintOffset = { x: 0, y: 0 }

/** ブラウザ・プリンタの印刷ダイアログで確認してもらう項目 */
export const printChecklist = (widthMm: number, heightMm: number): ChecklistItem[] => [
  {
    label: '用紙サイズ',
    value: `はがき（${widthMm} × ${heightMm} mm）`,
    note: '「フチなし」の用紙は選ばない。フチなしだとプリンタが約4%拡大して印刷します',
  },
  { label: '拡大縮小', value: '100%', note: '「用紙に合わせる」はオフ' },
  { label: '余白', value: 'なし' },
  { label: 'ヘッダーとフッター', value: 'オフ' },
  { label: '両面印刷', value: 'オフ' },
]

export interface KeyLike {
  key: string
  metaKey: boolean
  ctrlKey: boolean
  altKey: boolean
  shiftKey: boolean
}

/** Cmd+P (macOS) / Ctrl+P (Windows・Linux) か */
export const isPrintShortcut = (event: KeyLike): boolean =>
  event.key.toLowerCase() === 'p' &&
  (event.metaKey || event.ctrlKey) &&
  !event.altKey &&
  !event.shiftKey

/** 調整値を 0.1mm 単位に丸め、動かせる範囲に収める。数値でなければ 0 */
export const normalizeOffsetValue = (value: number): number => {
  if (!Number.isFinite(value)) return 0
  const clamped = Math.min(PRINT_OFFSET_LIMIT, Math.max(-PRINT_OFFSET_LIMIT, value))
  // -0 を残さない
  return Math.round(clamped * 10) / 10 || 0
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

/** 保存してあった値を印刷位置の調整として読む。形が違えば調整なしにする */
export const toPrintOffset = (value: unknown): PrintOffset => {
  if (!isRecord(value)) return { ...ZERO_OFFSET }
  const { x, y } = value
  return {
    x: typeof x === 'number' ? normalizeOffsetValue(x) : 0,
    y: typeof y === 'number' ? normalizeOffsetValue(y) : 0,
  }
}

/** 調整値の説明。例: 「右へ 1.5mm・上へ 0.5mm」。調整がなければ「調整なし」 */
export const describeOffset = (offset: PrintOffset): string => {
  const parts: string[] = []
  if (offset.x !== 0) parts.push(`${offset.x > 0 ? '右' : '左'}へ ${Math.abs(offset.x)}mm`)
  if (offset.y !== 0) parts.push(`${offset.y > 0 ? '下' : '上'}へ ${Math.abs(offset.y)}mm`)
  return parts.length > 0 ? parts.join('・') : '調整なし'
}

/**
 * 表示中の 1 枚の印刷。宛先も差出人もなければ白紙になるため、印刷しない (null)
 * @param recipient 表示中の宛先。宛先を読み込んでいなければ null
 * @param hasSender 差出人を印刷し、かつ差出人を読み込んである
 */
export const currentPrintJob = (
  recipient: RecipientAtena | null,
  hasSender: boolean,
): PrintJob | null =>
  recipient || hasSender ? { label: '表示中の1枚', sheets: [recipient] } : null
