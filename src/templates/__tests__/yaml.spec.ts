import { describe, expect, it } from 'vite-plus/test'

import hagaki from '@/formats/hagaki.yml'
import kansei from '../hagaki-kansei.yml'

describe('YAML テンプレートの読み込み', () => {
  it('YAML をオブジェクトとして import できる', () => {
    expect(kansei).toEqual({ name: '官製はがき', format: 'hagaki' })
  })

  it('数値や文字列、null の型が保たれる', () => {
    expect(hagaki).toMatchObject({
      layout: { width: 100, header: { imageSrc: 'header' } },
      elements: {
        recipientAddress: { font: { size: 5, color: '#000000' }, frame: { left: 70 } },
      },
    })
  })
})
