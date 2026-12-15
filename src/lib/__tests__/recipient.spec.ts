import { describe, expect, it } from 'vite-plus/test'

import { appendRecipients, buildRecipientAtena } from '../recipient'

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
      { id: 0, contact: sato, checked: true },
      { id: 1, contact: suzuki, checked: true },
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
    const current = [{ id: 5, contact: sato, checked: false }]
    const result = appendRecipients(current, [suzuki])
    expect(result.recipients).toEqual([
      { id: 5, contact: sato, checked: false },
      { id: 6, contact: suzuki, checked: true },
    ])
  })
})
