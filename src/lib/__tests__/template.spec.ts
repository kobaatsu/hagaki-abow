import { describe, expect, it } from 'vite-plus/test'

import hagaki from '@/formats/hagaki.yml'
import kamome from '@/templates/hagaki-kamome.yml'
import kanseiHorizontal from '@/templates/hagaki-kansei-horizontal.yml'
import kansei from '@/templates/hagaki-kansei.yml'
import nenga from '@/templates/hagaki-nenga.yml'
import type { Format, Formats, Template } from '@/types/Templates'
import { isFormat, isFormats, isTemplate, resolveTemplate } from '../template'

const REMOVE = Symbol('remove')

/** source を複製し、path の値を差し替える (REMOVE なら削除) */
const cloneWith = (source: unknown, path: string[], value: unknown): unknown => {
  const data: unknown = structuredClone(source)
  const parentPath = path.slice(0, -1)
  const key = path[path.length - 1]
  const parent = parentPath.reduce<unknown>(
    (node, k) => (typeof node === 'object' && node !== null ? Reflect.get(node, k) : undefined),
    data,
  )
  if (typeof parent !== 'object' || parent === null || key === undefined) {
    throw new Error(`パス ${path.join('.')} が見つかりません`)
  }
  if (value === REMOVE) Reflect.deleteProperty(parent, key)
  else Reflect.set(parent, key, value)
  return data
}

/** はがきの用紙定義を複製し、path の値を差し替える */
const hagakiWith = (path: string[], value: unknown): unknown => cloneWith(hagaki, path, value)

const toFormat = (data: unknown): Format => {
  if (!isFormat(data)) throw new Error('用紙定義の形式が正しくありません')
  return data
}

const toTemplate = (data: unknown): Template => {
  if (!isTemplate(data)) throw new Error('テンプレートの形式が正しくありません')
  return data
}

describe('isFormat', () => {
  it('hagaki.yml を受け付ける', () => {
    expect(isFormat(hagaki)).toBe(true)
  })

  it('必須の要素がなければ拒否する', () => {
    expect(isFormat(hagakiWith(['elements', 'senderAddress'], REMOVE))).toBe(false)
    expect(isFormat(hagakiWith(['layout', 'stamp'], REMOVE))).toBe(false)
  })

  it('未知の項目 (キーのタイポ) があれば拒否する', () => {
    expect(isFormat(hagakiWith(['elements', 'sendertAddress'], {}))).toBe(false)
    expect(isFormat(hagakiWith(['elements', 'senderName', 'font', 'sizePt'], 12))).toBe(false)
  })

  it('direction に想定外の値があれば拒否する', () => {
    expect(isFormat(hagakiWith(['elements', 'recipientAddress', 'direction'], 'diagonal'))).toBe(
      false,
    )
  })

  it('frame の数値が文字列なら拒否する', () => {
    expect(isFormat(hagakiWith(['layout', 'recipientZip', 'digit0', 'left'], '44'))).toBe(false)
  })

  it('郵便番号枠の桁が欠けていれば拒否する', () => {
    expect(isFormat(hagakiWith(['layout', 'recipientZip', 'digit6'], REMOVE))).toBe(false)
    expect(isFormat(hagakiWith(['layout', 'senderZip', 'digit3_6'], REMOVE))).toBe(false)
  })

  it('郵便番号の要素は font 以外の項目を拒否する', () => {
    const frame = { left: 44, top: 12, width: 48, height: 8.5 }
    expect(isFormat(hagakiWith(['elements', 'recipientZip', 'frame'], frame))).toBe(false)
  })

  it('footer は null か画像要素のみ受け付ける', () => {
    const footer = { frame: { left: 5.3, top: 130, width: 89, height: 13 }, imageSrc: 'x' }
    expect(isFormat(hagakiWith(['layout', 'footer'], footer))).toBe(true)
    expect(isFormat(hagakiWith(['layout', 'footer'], 0))).toBe(false)
    expect(isFormat(hagakiWith(['layout', 'footer'], { imageSrc: 'x' }))).toBe(false)
  })
})

describe('isFormats', () => {
  it('定義済みの用紙がすべて揃っていれば受け付ける', () => {
    expect(isFormats({ hagaki })).toBe(true)
    expect(isFormats({})).toBe(false)
  })
})

describe('isTemplate', () => {
  it('すべてのテンプレートを受け付ける', () => {
    expect(isTemplate(kansei)).toBe(true)
    expect(isTemplate(kanseiHorizontal)).toBe(true)
    expect(isTemplate(nenga)).toBe(true)
    expect(isTemplate(kamome)).toBe(true)
  })

  it('未知の用紙を指定していれば拒否する', () => {
    expect(isTemplate(cloneWith(kansei, ['format'], 'a4'))).toBe(false)
  })

  it('未知の項目があれば拒否する', () => {
    expect(isTemplate(cloneWith(kansei, ['element'], {}))).toBe(false)
  })

  it('オブジェクト以外は拒否する', () => {
    expect(isTemplate(null)).toBe(false)
    expect(isTemplate('官製はがき')).toBe(false)
  })
})

describe('resolveTemplate', () => {
  const format = toFormat(hagaki)
  const formats: Formats = { hagaki: format }

  it('差分がなければ用紙の共通定義と同じになる', () => {
    expect(resolveTemplate(formats, toTemplate(kansei))).toEqual(format)
  })

  it('frame の一部だけを上書きし、残りは共通定義を引き継ぐ', () => {
    const { elements } = resolveTemplate(formats, toTemplate(kamome))
    expect(elements.senderAddress.frame).toEqual({ left: 24.8, top: 57, width: 5.9, height: 62 })
    expect(elements.senderAddress.font).toEqual(format.elements.senderAddress.font)
  })

  it('郵便番号枠は桁ごとに一部だけ上書きできる', () => {
    const { layout } = resolveTemplate(formats, toTemplate(kamome))
    expect(layout.senderZip).toEqual({
      digit0_2: { ...format.layout.senderZip.digit0_2, top: 123 },
      digit3_6: { ...format.layout.senderZip.digit3_6, top: 123 },
    })
    expect(layout.recipientZip).toEqual(format.layout.recipientZip)
  })

  it('共通定義にない項目を追加できる', () => {
    const { layout, elements } = resolveTemplate(formats, toTemplate(kanseiHorizontal))
    expect(elements.senderName.align).toBe('center')
    expect(elements.senderName.direction).toBe('horizontal')
    expect(layout).toEqual(format.layout)
  })

  it('共通定義で null の footer を画像要素で置き換えられる', () => {
    expect(resolveTemplate(formats, toTemplate(kansei)).layout.footer).toBeNull()
    expect(resolveTemplate(formats, toTemplate(kamome)).layout.footer).toEqual({
      frame: { left: 5.3, top: 130, width: 89, height: 13 },
      imageSrc: 'kamome-kuji',
    })
  })

  it('結果は元の用紙定義・テンプレートと参照を共有しない', () => {
    const template = toTemplate(kamome)
    const originalLayout = structuredClone(format.layout)
    const resolved = resolveTemplate(formats, template)
    resolved.layout.stamp.frame.top = 999
    resolved.layout.senderZip.digit0_2.top = 999
    if (resolved.layout.footer) resolved.layout.footer.frame.top = 999
    expect(format.layout).toEqual(originalLayout)
    expect(resolveTemplate(formats, template).layout.footer?.frame.top).toBe(130)
  })

  it('差分に未知の項目や型違いがあれば例外を投げる', () => {
    const withTypo = toTemplate(cloneWith(kamome, ['elements', 'sendertAddress'], {}))
    expect(() => resolveTemplate(formats, withTypo)).toThrow('hagaki')
    const withWrongType = toTemplate(cloneWith(kamome, ['layout', 'senderZip', 'digit0_2'], 1))
    expect(() => resolveTemplate(formats, withWrongType)).toThrow('hagaki')
  })

  it('footer を部分的に指定して画像要素にならなければ例外を投げる', () => {
    const partialFooter = toTemplate(cloneWith(kansei, ['layout'], { footer: { imageSrc: 'x' } }))
    expect(() => resolveTemplate(formats, partialFooter)).toThrow('hagaki')
  })
})
