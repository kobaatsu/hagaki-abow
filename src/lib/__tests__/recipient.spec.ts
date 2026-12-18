import { describe, expect, it } from 'vite-plus/test'

import {
  appendRecipients,
  buildRecipientAtena,
  defaultHonorific,
  entryToAtena,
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
      honorifics: ['様'],
      organization: null,
    })
  })

  it('アドレスブックで敬称が指定されていればそちらを使う', () => {
    expect(buildRecipientAtena(contact({ honorificSuffix: '先生' })).honorifics).toEqual(['先生'])
  })

  it('指定した敬称を本人の行に付け、連名の行には「様」を付ける', () => {
    const atena = buildRecipientAtena(
      contact({
        honorificSuffix: '先生',
        relatedNames: [
          { label: '配偶者', value: '花子' },
          { label: '子', value: '一郎' },
        ],
      }),
      [0, 1],
      '殿',
    )
    expect(atena.names.map((n) => n.givenName)).toEqual(['太郎', '花子', '一郎'])
    expect(atena.honorifics).toEqual(['殿', '様', '様'])
  })

  it('指定した敬称が空白だけなら初期値を使う', () => {
    expect(buildRecipientAtena(contact({ honorificSuffix: '先生' }), [], ' ').honorifics).toEqual([
      '先生',
    ])
  })

  it('法人として扱う場合も、指定した敬称を会社名に付ける', () => {
    const atena = buildRecipientAtena(
      contact({ isCompany: true, organization: '株式会社ハガキ' }),
      [],
      '様',
    )
    expect(atena.honorifics).toEqual(['様'])
  })

  it('法人カードは会社名に「御中」を付ける', () => {
    const atena = buildRecipientAtena(contact({ isCompany: true, organization: '株式会社ハガキ' }))
    expect(atena.names).toEqual([{ familyName: '株式会社ハガキ', givenName: '' }])
    expect(atena.honorifics).toEqual(['御中'])
  })

  it('X-ABShowAs のない会社だけの vCard (FN と ORG が同じ) にも「御中」を付ける', () => {
    const [company] = parseVCards(
      'BEGIN:VCARD\nVERSION:3.0\nN:;;;;\nFN:株式会社ハガキ\nORG:株式会社ハガキ\nEND:VCARD',
    )
    if (company === undefined) throw new Error('vCard を読み込めませんでした')
    const atena = buildRecipientAtena(company)
    expect(atena.names).toEqual([{ familyName: '株式会社ハガキ', givenName: '' }])
    expect(atena.honorifics).toEqual(['御中'])
  })

  it('個人は所属を印刷する指定があれば所属を入れる', () => {
    const person = contact({ organization: '株式会社ハガキ' })
    expect(buildRecipientAtena(person, [], '', true).organization).toBe('株式会社ハガキ')
    expect(buildRecipientAtena(person, [], '', false).organization).toBeNull()
  })

  it('法人として扱う場合は、所属を印刷する指定があっても所属を入れない', () => {
    const atena = buildRecipientAtena(
      contact({ isCompany: true, organization: '株式会社ハガキ' }),
      [],
      '',
      true,
    )
    expect(atena.organization).toBeNull()
  })

  it('個人名がなければ法人として扱う', () => {
    const atena = buildRecipientAtena(
      contact({ familyName: '', givenName: '', organization: 'ハガキ商会' }),
    )
    expect(atena.names).toEqual([{ familyName: 'ハガキ商会', givenName: '' }])
    expect(atena.honorifics).toEqual(['御中'])
  })

  it('優先度の順位が最も小さい住所を使う', () => {
    const atena = buildRecipientAtena(
      contact({
        addresses: [address(), address({ postalCode: '987-6543', preference: 1 })],
      }),
    )
    expect(atena.zip).toBe('987-6543')
  })

  it('住所がなければ郵便番号と住所は空', () => {
    const atena = buildRecipientAtena(contact({ addresses: [] }))
    expect(atena.zip).toBe('')
    expect(atena.address).toEqual([])
  })
})

describe('entryToAtena', () => {
  it('宛名ごとの設定 (連名・敬称・所属) を反映する', () => {
    const c = contact({
      organization: 'あおぞら商事',
      relatedNames: [{ label: '妻', value: '佐藤 花子' }],
    })
    const atena = entryToAtena({
      id: 1,
      contact: c,
      checked: true,
      relatedNameIndexes: [0],
      honorific: '先生',
      printOrg: true,
    })
    expect(atena).toEqual(buildRecipientAtena(c, [0], '先生', true))
    expect(atena.honorifics).toEqual(['先生', '様'])
    expect(atena.organization).toBe('あおぞら商事')
  })
})

describe('defaultHonorific', () => {
  it('アドレスブックで敬称が指定されていればそれを使う', () => {
    expect(defaultHonorific(contact({ honorificSuffix: ' 先生 ' }))).toBe('先生')
    expect(
      defaultHonorific(
        contact({ honorificSuffix: '様', isCompany: true, organization: '株式会社ハガキ' }),
      ),
    ).toBe('様')
  })

  it('指定がなければ、個人は「様」、法人として扱う場合は「御中」', () => {
    expect(defaultHonorific(contact())).toBe('様')
    expect(defaultHonorific(contact({ isCompany: true, organization: '株式会社ハガキ' }))).toBe(
      '御中',
    )
    expect(
      defaultHonorific(contact({ familyName: '', givenName: '', organization: 'ハガキ商会' })),
    ).toBe('御中')
  })
})

describe('appendRecipients', () => {
  const sato = contact()
  const suzuki = contact({ familyName: '鈴木', givenName: '花子' })

  it('末尾に追加し、読み込んだ順に id を振って印刷対象にする', () => {
    const result = appendRecipients([], [sato, suzuki])
    expect(result.recipients).toEqual([
      {
        id: 0,
        contact: sato,
        checked: true,
        relatedNameIndexes: [],
        honorific: '様',
        printOrg: false,
      },
      {
        id: 1,
        contact: suzuki,
        checked: true,
        relatedNameIndexes: [],
        honorific: '様',
        printOrg: false,
      },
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

  it('読み込んだ宛先の敬称は、アドレスブックの敬称か「様」「御中」にする', () => {
    const company = contact({ isCompany: true, organization: '株式会社ハガキ' })
    const teacher = contact({ familyName: '田中', honorificSuffix: '先生' })
    const result = appendRecipients([], [company, teacher])
    expect(result.recipients.map((r) => r.honorific)).toEqual(['御中', '先生'])
  })

  it('同じファイルの中で重複していても1件だけ追加する', () => {
    const result = appendRecipients([], [sato, { ...sato }])
    expect(result.added).toBe(1)
    expect(result.duplicated).toBe(1)
  })

  it('既存の宛先のチェック状態は変えず、id は既存の最大値の次から振る', () => {
    const current = [
      {
        id: 5,
        contact: sato,
        checked: false,
        relatedNameIndexes: [],
        honorific: '先生',
        printOrg: false,
      },
    ]
    const result = appendRecipients(current, [suzuki])
    expect(result.recipients).toEqual([
      {
        id: 5,
        contact: sato,
        checked: false,
        relatedNameIndexes: [],
        honorific: '先生',
        printOrg: false,
      },
      {
        id: 6,
        contact: suzuki,
        checked: true,
        relatedNameIndexes: [],
        honorific: '様',
        printOrg: false,
      },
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
