import { describe, expect, it } from 'vite-plus/test'

import { mount } from '@vue/test-utils'
import Names from '../Names.vue'

import type { PersonName } from '@/types/Name'
import type { Frame, TextElement } from '@/types/Templates'

const mountNames = (names: PersonName[]) => mount(Names, { props: { names } })

/** 各行の欄の並び (クラス名) */
const slotsOf = (wrapper: ReturnType<typeof mountNames>): string[][] =>
  wrapper
    .findAll('.name-line')
    .map((line) =>
      line
        .findAll('.name-slot')
        .map((slot) =>
          slot.classes('family-name') ? 'family' : slot.classes('name') ? 'given' : '',
        ),
    )

describe('Names', () => {
  it('敬称は行ごとに、names と同じ並びで付ける', () => {
    const wrapper = mount(Names, {
      props: {
        names: [
          { familyName: '佐藤', givenName: '太郎' },
          { familyName: '', givenName: '花子' },
        ],
        honorifics: ['先生', '様'],
      },
    })
    expect(wrapper.findAll('.honorific').map((s) => s.text())).toEqual(['先生', '様'])
  })

  it('敬称がなければ敬称の欄を出さない', () => {
    const wrapper = mountNames([{ familyName: '佐藤', givenName: '太郎' }])
    expect(wrapper.findAll('.honorific')).toHaveLength(0)
  })

  it('名が空の行でも、ほかの行に名があれば名の欄を確保する', () => {
    const wrapper = mountNames([
      { familyName: '佐藤', givenName: '' },
      { familyName: '', givenName: 'さくら' },
    ])
    expect(slotsOf(wrapper)).toEqual([
      ['family', 'given'],
      ['family', 'given'],
    ])
  })

  it('姓が空の行でも、ほかの行に姓があれば姓の欄を確保する', () => {
    const wrapper = mountNames([
      { familyName: '佐藤', givenName: '一郎' },
      { familyName: '', givenName: 'さくら' },
      { familyName: '山田', givenName: '花子' },
    ])
    expect(slotsOf(wrapper)).toEqual([
      ['family', 'given'],
      ['family', 'given'],
      ['family', 'given'],
    ])
    expect(wrapper.findAll('.family-name').map((s) => s.text())).toEqual(['佐藤', '', '山田'])
  })

  it('どの行にも名がなければ名の欄を出さない', () => {
    const wrapper = mountNames([{ familyName: '佐藤商店', givenName: '' }])
    expect(slotsOf(wrapper)).toEqual([['family']])
  })

  describe('QR コードを印刷するときの差出人名の位置', () => {
    const font = { fontFamily: ['serif'], size: 12, color: '#000000' }
    const element = (direction?: TextElement['direction']): TextElement => ({
      font,
      direction,
      frame: { left: 6, top: 100, width: 15, height: 35 },
    })
    const qrFrame: Frame = { left: 6, top: 115, width: 15, height: 20 }
    const styleOf = (props: Record<string, unknown>): CSSStyleDeclaration =>
      (mount(Names, { props }).element as HTMLElement).style

    it('縦書きなら QR の枠の 4mm 手前で終わるよう、高さを保ったまま上に移動する', () => {
      const style = styleOf({ element: element(), qrFrame })
      expect(style.top).toBe('76mm')
      expect(style.height).toBe('35mm')
    })

    it('QR を印刷しなければ枠の位置のまま', () => {
      expect(styleOf({ element: element() }).top).toBe('100mm')
    })

    it('横書きなら位置を変えない', () => {
      expect(styleOf({ element: element('horizontal'), qrFrame }).top).toBe('100mm')
    })

    it('宛名には適用しない', () => {
      expect(styleOf({ element: element(), qrFrame, isRecipient: true }).top).toBe('100mm')
    })
  })

  describe('所属', () => {
    it('所属があれば名前の前に 1 行で出す', () => {
      const wrapper = mount(Names, {
        props: {
          names: [{ familyName: '佐藤', givenName: '太郎' }],
          organization: '株式会社ハガキ',
        },
      })
      const lines = wrapper.findAll('.names > div')
      expect(lines.map((l) => l.classes()[0])).toEqual(['organization-line', 'name-line'])
      expect(lines[0]?.text()).toBe('株式会社ハガキ')
    })

    it('所属が null なら所属の行を出さない', () => {
      const wrapper = mount(Names, {
        props: { names: [{ familyName: '佐藤', givenName: '太郎' }], organization: null },
      })
      expect(wrapper.find('.organization-line').exists()).toBe(false)
    })
  })
})
