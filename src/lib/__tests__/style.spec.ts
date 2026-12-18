import { describe, expect, it } from 'vite-plus/test'

import { fitFontSize, frameToStyle, mm } from '../style'

describe('fitFontSize', () => {
  it('枠に収まるなら元の大きさのまま', () => {
    // 4mm × 8em = 32mm ≦ 35mm
    expect(fitFontSize(4, 35, 8)).toBe(4)
  })

  it('収まらなければ枠の長さに合わせて 0.01mm 単位で切り下げる', () => {
    // 35mm / 8.5em ≒ 4.1176mm
    expect(fitFontSize(5, 35, 8.5)).toBe(4.11)
  })

  it('文字がなければ元の大きさのまま', () => {
    expect(fitFontSize(5, 35, 0)).toBe(5)
  })

  it('枠の長さが分からなければ元の大きさのまま', () => {
    expect(fitFontSize(5, 0, 8)).toBe(5)
  })
})

describe('mm', () => {
  it('数値に mm を付けた文字列を返す', () => {
    expect(mm(10)).toBe('10mm')
    expect(mm(0)).toBe('0mm')
    expect(mm(12.5)).toBe('12.5mm')
  })
})

describe('frameToStyle', () => {
  it('配置枠を left / top / width / height の mm 指定に変換する', () => {
    expect(frameToStyle({ left: 1, top: 2, width: 3.5, height: 4 })).toEqual({
      left: '1mm',
      top: '2mm',
      width: '3.5mm',
      height: '4mm',
    })
  })
})
