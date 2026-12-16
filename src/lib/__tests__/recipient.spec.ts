import { describe, expect, it } from 'vite-plus/test'

import {
  appendRecipients,
  buildRecipientAtena,
  hasCompleteAtena,
  loadResultMessage,
  partitionByAtena,
} from '../recipient'
import { parseVCards } from '../vcard'

import type { Contact, PostalAddress } from '@/types/Contact'

const address = (overrides: Partial<PostalAddress> = {}): PostalAddress => ({
  label: '自宅',
  postalCode: '100-0001',
  region: '東京都',
  locality: '千代田区',
  street: '千代田1-1-1\nあおぞらマンション 1203号室',
  country: '',
  preference: null,
  ...overrides,
})

const contact = (overrides: Partial<Contact> = {}): Contact => ({
  familyName: '佐藤',
  givenName: '太郎',
  honorificSuffix: '',
  organization: '',
  isCompany: false,
  addresses: [address()],
  emails: [],
  relatedNames: [],
  ...overrides,
})

describe('buildRecipientAtena', () => {
  it('個人は本人の名前に「様」を付ける', () => {
    expect(buildRecipientAtena(contact())).toEqual({
      zip: '100-0001',
      address: ['東京都千代田区千代田1-1-1', 'あおぞらマンション 1203号室'],
      names: [{ familyName: '佐藤', givenName: '太郎' }],
      honorific: '様',
    })
  })

  it('アドレスブックで敬称が指定されていればそちらを使う', () => {
    expect(buildRecipientAtena(contact({ honorificSuffix: '先生' })).honorific).toBe('先生')
  })

  it('法人カードは会社名に「御中」を付ける', () => {
    const atena = buildRecipientAtena(contact({ isCompany: true, organization: '株式会社ハガキ' }))
    expect(atena.names).toEqual([{ familyName: '株式会社ハガキ', givenName: '' }])
    expect(atena.honorific).toBe('御中')
  })

  it('X-ABShowAs のない会社だけの vCard (FN と ORG が同じ) にも「御中」を付ける', () => {
    const [company] = parseVCards(
      'BEGIN:VCARD\nVERSION:3.0\nN:;;;;\nFN:株式会社ハガキ\nORG:株式会社ハガキ\nEND:VCARD',
    )
    if (company === undefined) throw new Error('vCard を読み込めませんでした')
    const atena = buildRecipientAtena(company)
    expect(atena.names).toEqual([{ familyName: '株式会社ハガキ', givenName: '' }])
    expect(atena.honorific).toBe('御中')
  })

  it('個人名がなければ法人として扱う', () => {
    const atena = buildRecipientAtena(
      contact({ familyName: '', givenName: '', organization: 'ハガキ商会' }),
    )
    expect(atena.names).toEqual([{ familyName: 'ハガキ商会', givenName: '' }])
    expect(atena.honorific).toBe('御中')
  })

  it('優先度の順位が最も小さい住所を使う', () => {
    const atena = buildRecipientAtena(
      contact({
        addresses: [address(), address({ postalCode: '963-8001', preference: 1 })],
      }),
    )
    expect(atena.zip).toBe('963-8001')
  })

  it('住所がなければ郵便番号と住所は空', () => {
    const atena = buildRecipientAtena(contact({ addresses: [] }))
    expect(atena.zip).toBe('')
    expect(atena.address).toEqual([])
  })
})

describe('appendRecipients', () => {
  const sato = contact()
  const suzuki = contact({ familyName: '鈴木', givenName: '花子' })

  it('末尾に追加し、読み込んだ順に id を振って印刷対象にする', () => {
    const result = appendRecipients([], [sato, suzuki])
    expect(result.recipients).toEqual([
      { id: 0, contact: sato, checked: true, relatedNameIndexes: [] },
      { id: 1, contact: suzuki, checked: true, relatedNameIndexes: [] },
    ])
    expect(result.added).toBe(2)
    expect(result.duplicated).toBe(0)
  })

  it('一覧にある連絡先と内容が同じものは追加しない', () => {
    const first = appendRecipients([], [sato])
    const result = appendRecipients(first.recipients, [{ ...sato }, suzuki])
    expect(result.recipients.map((r) => r.contact.familyName)).toEqual(['佐藤', '鈴木'])
    expect(result.added).toBe(1)
    expect(result.duplicated).toBe(1)
  })

  it('同じファイルの中で重複していても1件だけ追加する', () => {
    const result = appendRecipients([], [sato, { ...sato }])
    expect(result.added).toBe(1)
    expect(result.duplicated).toBe(1)
  })

  it('既存の宛先のチェック状態は変えず、id は既存の最大値の次から振る', () => {
    const current = [{ id: 5, contact: sato, checked: false, relatedNameIndexes: [] }]
    const result = appendRecipients(current, [suzuki])
    expect(result.recipients).toEqual([
      { id: 5, contact: sato, checked: false, relatedNameIndexes: [] },
      { id: 6, contact: suzuki, checked: true, relatedNameIndexes: [] },
    ])
  })
})

describe('hasCompleteAtena', () => {
  it('郵便番号・住所・宛名がそろっていれば true', () => {
    expect(hasCompleteAtena(contact())).toBe(true)
    expect(hasCompleteAtena(contact({ isCompany: true, organization: '株式会社ハガキ' }))).toBe(
      true,
    )
  })

  it('住所が登録されていなければ false', () => {
    expect(hasCompleteAtena(contact({ addresses: [] }))).toBe(false)
  })

  it('印刷に使う住所の郵便番号が 7 桁そろっていなければ false', () => {
    expect(hasCompleteAtena(contact({ addresses: [address({ postalCode: '' })] }))).toBe(false)
    expect(hasCompleteAtena(contact({ addresses: [address({ postalCode: '100' })] }))).toBe(false)
  })

  it('郵便番号だけで住所の文字がなければ false', () => {
    const empty = address({ region: '', locality: '', street: '' })
    expect(hasCompleteAtena(contact({ addresses: [empty] }))).toBe(false)
  })

  it('個人名も会社名もなければ false', () => {
    expect(hasCompleteAtena(contact({ familyName: '', givenName: '' }))).toBe(false)
  })

  it('優先する住所で判定する (ほかの住所がそろっていても使わない)', () => {
    const preferred = address({ postalCode: '', preference: 1 })
    expect(hasCompleteAtena(contact({ addresses: [address(), preferred] }))).toBe(false)
  })
})

describe('partitionByAtena', () => {
  it('宛名がそろっているものとそろっていないものに、順序を保って分ける', () => {
    const a = contact({ familyName: '佐藤' })
    const b = contact({ familyName: '鈴木', addresses: [] })
    const c = contact({ familyName: '田中' })
    expect(partitionByAtena([a, b, c])).toEqual({ accepted: [a, c], rejected: [b] })
  })
})

describe('loadResultMessage', () => {
  it('追加した件数を伝える', () => {
    expect(loadResultMessage(3, 0, 0)).toEqual({
      type: 'success',
      text: '3 件の宛先を読み込みました',
    })
  })

  it('一覧にあったものと、宛名が足りず読み込まなかったものの件数を添える', () => {
    expect(loadResultMessage(3, 1, 2)).toEqual({
      type: 'success',
      text: '3 件の宛先を読み込みました（一覧にある 1 件は除きました。2 件は郵便番号・住所・宛名が足りないため読み込みませんでした）',
    })
  })

  it('1 件も追加せず、宛名が足りないものがあれば警告する', () => {
    expect(loadResultMessage(0, 0, 2)).toEqual({
      type: 'warning',
      text: '宛先を読み込めませんでした（2 件は郵便番号・住所・宛名が足りないため読み込みませんでした）',
    })
  })

  it('すべて一覧にあれば読み込み済みと伝える', () => {
    expect(loadResultMessage(0, 2, 0)).toEqual({
      type: 'info',
      text: 'すでに読み込み済みの宛先です',
    })
  })
})
