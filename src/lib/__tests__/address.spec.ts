import { describe, expect, it } from 'vite-plus/test'

import {
  formatAddressFlat,
  formatAddressLines,
  pickZip,
  preferredAddressIndex,
  toAddressLines,
  isCompleteZip,
  toZipDigits,
} from '../address'

import type { Contact, PostalAddress } from '@/types/Contact'

const address = (overrides: Partial<PostalAddress> = {}): PostalAddress => ({
  label: '自宅',
  postalCode: '963-8001',
  region: '福島県',
  locality: '郡山市',
  street: '清水町1-2-3\nコーポ サー・伊藤411',
  country: '',
  preference: null,
  ...overrides,
})

const contact = (addresses: PostalAddress[]): Contact => ({
  familyName: '斉藤',
  givenName: '一郎',
  honorificSuffix: '',
  organization: '',
  isCompany: false,
  addresses,
  emails: [],
  relatedNames: [],
})

describe('toAddressLines', () => {
  it('1行目を都道府県〜番地、2行目以降を建物名にする', () => {
    expect(toAddressLines(address())).toEqual(['福島県郡山市清水町1-2-3', 'コーポ サー・伊藤411'])
  })

  it('行の中の半角・全角の空白では区切らない', () => {
    const lines = toAddressLines(address({ street: '千代田1-1-1\nあおぞらマンション　1203号室' }))
    expect(lines).toEqual(['福島県郡山市千代田1-1-1', 'あおぞらマンション　1203号室'])
  })

  it('建物名がなければ1行になる', () => {
    expect(toAddressLines(address({ street: '清水町1-2-3' }))).toEqual(['福島県郡山市清水町1-2-3'])
  })

  it('空の行は含めない', () => {
    expect(toAddressLines(address({ region: '', locality: '', street: '' }))).toEqual([])
  })
})

describe('formatAddressLines / formatAddressFlat', () => {
  const person = contact([address(), address({ region: '東京都', locality: '千代田区' })])

  it('index 番目の住所を使う', () => {
    expect(formatAddressLines(person, 1)[0]).toBe('東京都千代田区清水町1-2-3')
  })

  it('1行にするときは半角空白でつなぐ', () => {
    expect(formatAddressFlat(person, 0)).toBe('福島県郡山市清水町1-2-3 コーポ サー・伊藤411')
  })

  it('連絡先や住所がなければ空になる', () => {
    expect(formatAddressLines(null)).toEqual([])
    expect(formatAddressLines(person, 5)).toEqual([])
    expect(formatAddressFlat(null)).toBe('')
  })
})

describe('pickZip', () => {
  it('index 番目の住所の郵便番号を返す', () => {
    const person = contact([address(), address({ postalCode: '100-0001' })])
    expect(pickZip(person, 1)).toBe('100-0001')
    expect(pickZip(person, 5)).toBe('')
    expect(pickZip(null)).toBe('')
  })
})

describe('preferredAddressIndex', () => {
  it('優先度の順位が最も小さい住所の位置を返す', () => {
    const person = contact([address({ preference: 100 }), address(), address({ preference: 1 })])
    expect(preferredAddressIndex(person)).toBe(2)
  })

  it('優先度の指定がなければ先頭、連絡先や住所がなければ 0', () => {
    expect(preferredAddressIndex(contact([address(), address()]))).toBe(0)
    expect(preferredAddressIndex(contact([]))).toBe(0)
    expect(preferredAddressIndex(null)).toBe(0)
  })
})

describe('toZipDigits', () => {
  it('ハイフン付きの郵便番号を7桁に分ける', () => {
    expect(toZipDigits('246-0789')).toEqual(['2', '4', '6', '0', '7', '8', '9'])
  })

  it('全角数字・全角ハイフン・〒を扱える', () => {
    expect(toZipDigits('〒２４６－０７８９')).toEqual(['2', '4', '6', '0', '7', '8', '9'])
  })

  it('ハイフンなしでも7桁に分ける', () => {
    expect(toZipDigits('2460789')).toEqual(['2', '4', '6', '0', '7', '8', '9'])
  })

  it('足りない桁は空文字で埋める', () => {
    expect(toZipDigits('')).toEqual(['', '', '', '', '', '', ''])
    expect(toZipDigits('246')).toEqual(['2', '4', '6', '', '', '', ''])
  })
})

describe('isCompleteZip', () => {
  it('7 桁そろっていれば記号や全角数字を含んでもよい', () => {
    expect(isCompleteZip('246-0789')).toBe(true)
    expect(isCompleteZip('〒２４６－０７８９')).toBe(true)
  })

  it('空や桁が足りない・多いものはそろっていない', () => {
    expect(isCompleteZip('')).toBe(false)
    expect(isCompleteZip('246')).toBe(false)
    expect(isCompleteZip('246-07890')).toBe(false)
  })
})
