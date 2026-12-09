import { describe, expect, it } from 'vite-plus/test'

import { frameToStyle, mm } from '../style'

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
