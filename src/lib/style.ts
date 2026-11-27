/** レイアウト定義 (mm 単位) を CSS のスタイル値へ変換するユーティリティ。 */

import type { Font, Frame } from '@/types/Templates'

/** 数値 (mm) を CSS の長さ文字列に変換する */
export const mm = (value: number): string => `${value}mm`

/** 数値 (pt) を CSS の長さ文字列に変換する */
export const pt = (value: number): string => `${value}pt`

/** フォントの CSS スタイル (font-family / font-size / font-weight / color) に変換する */
export const fontToStyle = (font: Font): Record<string, string | number> => ({
  fontFamily: font.fontFamily.join(', '),
  fontSize: pt(font.size),
  fontWeight: font.weight ? font.weight : 400,
  color: font.color,
})

/** 配置枠を絶対配置用の CSS スタイル (left / top / width / height) に変換する */
export const frameToStyle = (frame: Frame): Record<string, string> => ({
  left: mm(frame.left),
  top: mm(frame.top),
  width: mm(frame.width),
  height: mm(frame.height),
})
