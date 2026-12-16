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

  describe('QR コードを印刷するときの差出人名の高さ', () => {
    const font = { fontFamily: ['serif'], size: 12, color: '#000000' }
    const element = (direction?: TextElement['direction']): TextElement => ({
      font,
      direction,
      frame: { left: 6, top: 68, width: 15, height: 68 },
    })
    const qrFrame: Frame = { left: 6, top: 115, width: 15, height: 20 }
    const heightOf = (props: Record<string, unknown>): string =>
      (mount(Names, { props }).element as HTMLElement).style.height

    it('縦書きなら QR の枠の 4mm 手前で終わる高さに詰める', () => {
      expect(heightOf({ element: element(), qrFrame })).toBe('43mm')
    })

    it('QR を印刷しなければ枠の高さのまま', () => {
      expect(heightOf({ element: element() })).toBe('68mm')
    })

    it('横書きなら高さを変えない', () => {
      expect(heightOf({ element: element('horizontal'), qrFrame })).toBe('68mm')
    })

    it('宛名には適用しない', () => {
      expect(heightOf({ element: element(), qrFrame, isRecipient: true })).toBe('68mm')
    })
  })
})
