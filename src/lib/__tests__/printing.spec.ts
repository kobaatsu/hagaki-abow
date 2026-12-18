import { describe, expect, it } from 'vite-plus/test'

import {
  currentPrintJob,
  describeOffset,
  isPrintShortcut,
  normalizeOffsetValue,
  PRINT_OFFSET_LIMIT,
  printChecklist,
  toPrintOffset,
} from '../printing'

import type { RecipientAtena } from '@/types/Recipient'

const key = (overrides: Partial<Parameters<typeof isPrintShortcut>[0]> = {}) => ({
  key: 'p',
  metaKey: false,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
  ...overrides,
})

describe('printChecklist', () => {
  it('用紙サイズに寸法を入れ、フチなしと両面印刷の注意を含む', () => {
    const items = printChecklist(100, 148)
    expect(items[0]?.value).toBe('はがき（100 × 148 mm）')
    expect(items[0]?.note).toContain('フチなし')
    expect(items.find((i) => i.label === '両面印刷')?.value).toBe('オフ')
    expect(items.find((i) => i.label === '拡大縮小')?.value).toBe('100%')
  })
})

describe('isPrintShortcut', () => {
  it('Cmd+P と Ctrl+P は印刷のショートカット', () => {
    expect(isPrintShortcut(key({ metaKey: true }))).toBe(true)
    expect(isPrintShortcut(key({ ctrlKey: true }))).toBe(true)
    // Caps Lock 中は大文字で届く
    expect(isPrintShortcut(key({ key: 'P', metaKey: true }))).toBe(true)
  })

  it('修飾キーなし・Shift や Alt 付き・別のキーは違う', () => {
    expect(isPrintShortcut(key())).toBe(false)
    expect(isPrintShortcut(key({ metaKey: true, shiftKey: true }))).toBe(false)
    expect(isPrintShortcut(key({ ctrlKey: true, altKey: true }))).toBe(false)
    expect(isPrintShortcut(key({ key: 'o', metaKey: true }))).toBe(false)
  })
})

describe('normalizeOffsetValue', () => {
  it('0.1mm 単位に丸める', () => {
    expect(normalizeOffsetValue(1.24)).toBe(1.2)
    expect(normalizeOffsetValue(-0.36)).toBe(-0.4)
    expect(normalizeOffsetValue(0.1 + 0.2)).toBe(0.3)
  })

  it('動かせる範囲に収める', () => {
    expect(normalizeOffsetValue(PRINT_OFFSET_LIMIT + 5)).toBe(PRINT_OFFSET_LIMIT)
    expect(normalizeOffsetValue(-PRINT_OFFSET_LIMIT - 5)).toBe(-PRINT_OFFSET_LIMIT)
  })

  it('数値でなければ 0、-0 は 0 にする', () => {
    expect(normalizeOffsetValue(Number.NaN)).toBe(0)
    expect(normalizeOffsetValue(Number.POSITIVE_INFINITY)).toBe(0)
    expect(Object.is(normalizeOffsetValue(-0.01), 0)).toBe(true)
  })
})

describe('toPrintOffset', () => {
  it('x と y を読み、範囲に収める', () => {
    expect(toPrintOffset({ x: 1.5, y: -20 })).toEqual({ x: 1.5, y: -PRINT_OFFSET_LIMIT })
  })

  it('形が違えば、その軸は 0 にする', () => {
    expect(toPrintOffset(null)).toEqual({ x: 0, y: 0 })
    expect(toPrintOffset('1,2')).toEqual({ x: 0, y: 0 })
    expect(toPrintOffset({ x: '1', y: 2 })).toEqual({ x: 0, y: 2 })
  })
})

describe('describeOffset', () => {
  it('向きと量を説明する', () => {
    expect(describeOffset({ x: 1.5, y: -0.5 })).toBe('右へ 1.5mm・上へ 0.5mm')
    expect(describeOffset({ x: -2, y: 0 })).toBe('左へ 2mm')
    expect(describeOffset({ x: 0, y: 3 })).toBe('下へ 3mm')
  })

  it('調整がなければ「調整なし」', () => {
    expect(describeOffset({ x: 0, y: 0 })).toBe('調整なし')
  })
})

describe('currentPrintJob', () => {
  const recipient: RecipientAtena = {
    address: ['東京都千代田区千代田1-1-1'],
    honorifics: ['様'],
    names: [{ familyName: '山田', givenName: '花子' }],
    organization: null,
    zip: '1000001',
  }

  it('宛先があれば、その 1 枚を印刷する', () => {
    expect(currentPrintJob(recipient, false)).toEqual({
      label: '表示中の1枚',
      sheets: [recipient],
    })
  })

  it('宛先がなくても、差出人があれば差出人だけの 1 枚を印刷する', () => {
    expect(currentPrintJob(null, true)?.sheets).toEqual([null])
  })

  it('宛先も差出人もなければ、白紙になるため印刷しない', () => {
    expect(currentPrintJob(null, false)).toBeNull()
  })
})
