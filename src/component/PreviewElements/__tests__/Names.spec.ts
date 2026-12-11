import { describe, expect, it } from 'vite-plus/test'

import { mount } from '@vue/test-utils'
import Names from '../Names.vue'

import type { PersonName } from '@/types/Name'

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
})
