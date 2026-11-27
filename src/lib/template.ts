/** YAML から読み込んだ用紙定義・テンプレートの検証と、テンプレート差分のマージ。 */

import {
  FORMAT_NAMES,
  TEXT_ALIGNS,
  TEXT_DIRECTIONS,
  type Elements,
  type Font,
  type Format,
  type FormatName,
  type Formats,
  type Frame,
  type ImageElement,
  type Layout,
  type QrcodeElement,
  type RecipientZipFrames,
  type SenderZipFrames,
  type StampElement,
  type Template,
  type TextAlign,
  type TextDirection,
  type TextElement,
  type ZipElement,
} from '@/types/Templates'

type UnknownRecord = Record<string, unknown>
type Guard<T> = (value: unknown) => value is T

const isRecord = (value: unknown): value is UnknownRecord =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value)

const isString = (value: unknown): value is string => typeof value === 'string'

/** 空でない配列で、すべての要素が guard を満たすか */
const isNonEmptyArrayOf =
  <T>(guard: Guard<T>): Guard<T[]> =>
  (value: unknown): value is T[] =>
    Array.isArray(value) && value.length > 0 && value.every(guard)

const isOneOf =
  <T extends string>(options: readonly T[]): Guard<T> =>
  (value: unknown): value is T =>
    options.some((option) => option === value)

/** 省略可能な項目。undefined か、guard を満たす値 */
const isOptional =
  <T>(guard: Guard<T>): Guard<T | undefined> =>
  (value: unknown): value is T | undefined =>
    value === undefined || guard(value)

const isNullable =
  <T>(guard: Guard<T>): Guard<T | null> =>
  (value: unknown): value is T | null =>
    value === null || guard(value)

/**
 * guards に列挙した項目をすべて満たし、それ以外の項目を持たないオブジェクトか。
 * 未知の項目を拒否することで、YAML のキーのタイポを検出する
 */
const isObjectOf =
  <T extends object>(guards: { [K in keyof Required<T>]: Guard<T[K]> }): Guard<T> =>
  (value: unknown): value is T => {
    if (!isRecord(value)) return false
    const knownKeys = Object.keys(guards)
    if (!Object.keys(value).every((key) => knownKeys.includes(key))) return false
    for (const key in guards) {
      if (!guards[key](value[key])) return false
    }
    return true
  }

const isTextAlign = isOneOf<TextAlign>(TEXT_ALIGNS)
const isTextDirection = isOneOf<TextDirection>(TEXT_DIRECTIONS)
const isFormatName = isOneOf<FormatName>(FORMAT_NAMES)

const isFrame = isObjectOf<Frame>({
  left: isNumber,
  top: isNumber,
  width: isNumber,
  height: isNumber,
})

const isFont = isObjectOf<Font>({
  fontFamily: isNonEmptyArrayOf(isString),
  size: isNumber,
  weight: isOptional(isNumber),
  color: isString,
})

const isTextElement = isObjectOf<TextElement>({
  frame: isFrame,
  font: isFont,
  align: isOptional(isTextAlign),
  direction: isOptional(isTextDirection),
})

const isZipElement = isObjectOf<ZipElement>({ font: isFont })
const isQrcodeElement = isObjectOf<QrcodeElement>({ frame: isFrame })

const isRecipientZipFrames = isObjectOf<RecipientZipFrames>({
  digit0: isFrame,
  digit1: isFrame,
  digit2: isFrame,
  digit3: isFrame,
  digit4: isFrame,
  digit5: isFrame,
  digit6: isFrame,
})

const isSenderZipFrames = isObjectOf<SenderZipFrames>({
  digit0_2: isFrame,
  digit3_6: isFrame,
})

const isStampElement = isObjectOf<StampElement>({
  frame: isFrame,
  frameColor: isString,
  imageSrc: isOptional(isString),
})

const isImageElement = isObjectOf<ImageElement>({
  frame: isFrame,
  imageSrc: isString,
})

const isLayout = isObjectOf<Layout>({
  width: isNumber,
  height: isNumber,
  recipientZip: isRecipientZipFrames,
  senderZip: isSenderZipFrames,
  stamp: isStampElement,
  header: isImageElement,
  footer: isNullable(isImageElement),
})

const isElements = isObjectOf<Elements>({
  recipientAddress: isTextElement,
  recipientName: isTextElement,
  recipientZip: isZipElement,
  senderAddress: isTextElement,
  senderName: isTextElement,
  senderZip: isZipElement,
  senderMailAddress: isQrcodeElement,
})

export const isFormat = isObjectOf<Format>({
  layout: isLayout,
  elements: isElements,
})

export const isFormats = (value: unknown): value is Formats =>
  isRecord(value) && FORMAT_NAMES.every((name) => isFormat(value[name]))

/** テンプレートの外形だけを検証する。差分の中身は resolveTemplate でマージ後に検証する */
export const isTemplate = isObjectOf<Template>({
  name: isString,
  format: isFormatName,
  layout: isOptional(isRecord),
  elements: isOptional(isRecord),
})

/**
 * base に override を深くマージした新しい値を返す。
 * オブジェクト同士は項目単位でマージし、それ以外は override で置き換える。
 * 戻り値は base / override と参照を共有しない
 */
const deepMerge = (base: unknown, override: unknown): unknown => {
  if (override === undefined) return structuredClone(base)
  if (!isRecord(base) || !isRecord(override)) return structuredClone(override)
  const keys = new Set([...Object.keys(base), ...Object.keys(override)])
  return Object.fromEntries([...keys].map((key) => [key, deepMerge(base[key], override[key])]))
}

/**
 * テンプレートの差分を、指定された用紙の共通定義に深くマージする。
 * マージ結果が Format の形式でなければ (未知の項目や型違いを含む) 例外を投げる
 */
export const resolveTemplate = (formats: Formats, template: Template): Format => {
  const base = formats[template.format]
  const merged = {
    layout: deepMerge(base.layout, template.layout),
    elements: deepMerge(base.elements, template.elements),
  }
  if (!isFormat(merged)) {
    throw new Error(
      `テンプレート「${template.name}」の差分が用紙 ${template.format} の形式と合いません`,
    )
  }
  return merged
}
