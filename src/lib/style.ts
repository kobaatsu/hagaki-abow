/** レイアウト定義 (mm 単位) を CSS のスタイル値へ変換するユーティリティ。 */

import type { Font, Frame } from '@/types/Templates'

/** 数値 (mm) を CSS の長さ文字列に変換する */
export const mm = (value: number): string => `${value}mm`

/** 数値 (pt) を CSS の長さ文字列に変換する */
export const pt = (value: number): string => `${value}pt`

/** 1mm あたりの pt 数 */
const PT_PER_MM = 72 / 25.4

/**
 * 1 行 (縦書きなら 1 列) が枠の長さに収まる文字サイズ (pt)。
 * 収まるなら size のまま、収まらなければ 0.1pt 単位で切り下げた大きさに縮める。
 * 枠の長さや行の長さが分からない (0 以下) ときは縮めない。
 * @param size 本来の文字サイズ (pt)
 * @param length 枠の行方向の長さ (mm)
 * @param ems 行の長さを文字サイズの何倍 (em) で表したもの
 */
export const fitFontSize = (size: number, length: number, ems: number): number => {
  if (ems <= 0 || length <= 0) return size
  const fit = Math.floor(((length * PT_PER_MM) / ems) * 10) / 10
  return Math.min(size, fit)
}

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
