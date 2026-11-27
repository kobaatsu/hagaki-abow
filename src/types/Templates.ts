/**
 * はがきレイアウトの型定義。
 * - src/formats/*.yml: 用紙ごとの共通定義 (Format)
 * - src/templates/*.yml: テンプレートごとの差分 (Template)
 */

/** 配置枠。単位は mm で、用紙の左上を原点とする */
export interface Frame {
  left: number
  top: number
  width: number
  height: number
}

export interface Font {
  fontFamily: string[]
  /** 文字サイズ (pt) */
  size: number
  weight?: number
  color: string
}

export const TEXT_ALIGNS = ['start', 'center', 'end'] as const
export type TextAlign = (typeof TEXT_ALIGNS)[number]

export const TEXT_DIRECTIONS = ['vertical', 'horizontal'] as const
export type TextDirection = (typeof TEXT_DIRECTIONS)[number]

/** 住所・氏名などの文字を流し込む要素 */
export interface TextElement {
  frame: Frame
  font: Font
  align?: TextAlign
  direction?: TextDirection
}

/** 郵便番号を流し込む要素。位置は Layout の郵便番号枠 (recipientZip / senderZip) に従う */
export interface ZipElement {
  font: Font
}

/** QRコードの枠 */
export interface QrcodeElement {
  frame: Frame
}

/** 宛先の郵便番号枠。7 桁を 1 桁ずつ配置する */
export interface RecipientZipFrames {
  digit0: Frame
  digit1: Frame
  digit2: Frame
  digit3: Frame
  digit4: Frame
  digit5: Frame
  digit6: Frame
}

/** 差出人の郵便番号枠。前半 3 桁と後半 4 桁に分けて配置する */
export interface SenderZipFrames {
  digit0_2: Frame
  digit3_6: Frame
}

/** 切手の位置を示す枠 */
export interface StampElement {
  frame: Frame
  frameColor: string
  /** 枠の中に画像を置く場合に指定する (年賀はがきの切手欄など) */
  imageSrc?: string
}

/** 画像を置く要素 */
export interface ImageElement {
  frame: Frame
  imageSrc: string
}

/** 用紙のレイアウト。データを流し込まない、用紙に印刷済みの要素 */
export interface Layout {
  width: number
  height: number
  recipientZip: RecipientZipFrames
  senderZip: SenderZipFrames
  stamp: StampElement
  header: ImageElement
  /** フッターがない場合は null */
  footer: ImageElement | null
}

/** 宛先・差出人のデータを流し込む位置 */
export interface Elements {
  recipientAddress: TextElement
  recipientName: TextElement
  recipientZip: ZipElement
  senderAddress: TextElement
  senderName: TextElement
  senderZip: ZipElement
  senderMailAddress: QrcodeElement
}

/** 用紙の種類。src/formats/<name>.yml と対応する */
export const FORMAT_NAMES = ['hagaki'] as const
export type FormatName = (typeof FORMAT_NAMES)[number]

/** 用紙ごとの共通定義 (src/formats/*.yml) */
export interface Format {
  layout: Layout
  elements: Elements
}

export type Formats = Record<FormatName, Format>

/** テンプレート (src/templates/*.yml)。format の定義に対する差分だけを持つ */
export interface Template {
  name: string
  format: FormatName
  /**
   * Layout / Elements に対する差分。項目単位で深くマージする。
   * 差分の中身はマージ後の Format として検証する
   */
  layout?: Record<string, unknown>
  elements?: Record<string, unknown>
}
