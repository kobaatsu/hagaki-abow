import { describe, expect, it } from 'vite-plus/test'

import { displayName, generateNames, splitRelatedName } from '../name'

import type { Contact } from '@/types/Contact'

const contact = (overrides: Partial<Contact> = {}): Contact => ({
  familyName: '佐藤',
  givenName: '一郎',
  honorificSuffix: '',
  organization: '',
  isCompany: false,
  addresses: [],
  emails: [],
  relatedNames: [
    { label: '配偶者', value: '佐藤 さくら' },
    { label: '子', value: '次郎' },
    { label: 'パートナー', value: '山田 花子' },
  ],
  ...overrides,
})

describe('splitRelatedName', () => {
  it('本人と同じ姓なら姓を空にする', () => {
    expect(splitRelatedName('佐藤 さくら', '佐藤')).toEqual({ familyName: '', givenName: 'さくら' })
    expect(splitRelatedName('佐藤　さくら', '佐藤')).toEqual({
      familyName: '',
      givenName: 'さくら',
    })
  })

  it('空白で区切られていなくても、本人の姓で始まれば姓を空にする', () => {
    expect(splitRelatedName(' 佐藤さくら ', '佐藤')).toEqual({
      familyName: '',
      givenName: 'さくら',
    })
  })

  it('本人と違う姓は、その行の姓として分ける', () => {
    expect(splitRelatedName('山田 花子', '佐藤')).toEqual({ familyName: '山田', givenName: '花子' })
    expect(splitRelatedName('山田　花子', '佐藤')).toEqual({
      familyName: '山田',
      givenName: '花子',
    })
  })

  it('空白区切りで先頭が本人の姓と一致しなければ、本人の姓で始まっていても別の姓とする', () => {
    expect(splitRelatedName('佐藤田 花子', '佐藤')).toEqual({
      familyName: '佐藤田',
      givenName: '花子',
    })
  })

  it('区切りがなく本人の姓で始まらなければ、境目が分からないため名として扱う', () => {
    expect(splitRelatedName('山田花子', '佐藤')).toEqual({ familyName: '', givenName: '山田花子' })
    expect(splitRelatedName('次郎', '佐藤')).toEqual({ familyName: '', givenName: '次郎' })
  })

  it('本人の姓がない、または取り除くと何も残らない場合は名として扱う', () => {
    expect(splitRelatedName('さくら', '')).toEqual({ familyName: '', givenName: 'さくら' })
    expect(splitRelatedName('佐藤', '佐藤')).toEqual({ familyName: '', givenName: '佐藤' })
  })
})

describe('generateNames', () => {
  it('連名を選ばなければ本人だけ', () => {
    expect(generateNames(contact())).toEqual([{ familyName: '佐藤', givenName: '一郎' }])
  })

  it('個人名がない会社だけの連絡先は、会社名を本人の行に出す (差出人が会社の場合)', () => {
    const company = contact({ familyName: '', givenName: '', organization: '株式会社ハガキ' })
    expect(generateNames(company)).toEqual([{ familyName: '株式会社ハガキ', givenName: '' }])
  })

  it('選んだ連名を vCard の並び順で続ける。姓が違う人はその行に姓を持つ', () => {
    expect(generateNames(contact(), [2, 1, 0])).toEqual([
      { familyName: '佐藤', givenName: '一郎' },
      { familyName: '', givenName: 'さくら' },
      { familyName: '', givenName: '次郎' },
      { familyName: '山田', givenName: '花子' },
    ])
  })

  it('存在しない位置や重複した位置は無視する', () => {
    expect(generateNames(contact(), [1, 1, 9])).toEqual([
      { familyName: '佐藤', givenName: '一郎' },
      { familyName: '', givenName: '次郎' },
    ])
  })

  it('名が空でも姓を表示するため本人の行を残す', () => {
    const person = contact({ familyName: '佐藤商店', givenName: '', relatedNames: [] })
    expect(generateNames(person)).toEqual([{ familyName: '佐藤商店', givenName: '' }])
  })

  it('連絡先がなければ空', () => {
    expect(generateNames(null, [0])).toEqual([])
  })
})

describe('displayName', () => {
  it('個人は「姓 名」', () => {
    expect(displayName(contact())).toBe('佐藤 一郎')
    expect(displayName(contact({ givenName: '' }))).toBe('佐藤')
  })

  it('法人カードや個人名がない場合は会社名', () => {
    expect(displayName(contact({ isCompany: true, organization: '佐藤商店' }))).toBe('佐藤商店')
    expect(displayName(contact({ familyName: '', givenName: '', organization: '佐藤商店' }))).toBe(
      '佐藤商店',
    )
  })

  it('連絡先がなければ空', () => {
    expect(displayName(null)).toBe('')
  })
})
