import { describe, expect, it } from 'vite-plus/test'
import {
  decodeVCardBytes,
  normalizeLabel,
  parseVCards,
  pickAddress,
  splitComponents,
} from '../vcard'

const encodeUtf16BE = (text: string, bom: boolean): Uint8Array => {
  const bytes: number[] = bom ? [0xfe, 0xff] : []
  for (const unit of text.split('').map((c) => c.charCodeAt(0))) bytes.push(unit >> 8, unit & 0xff)
  return new Uint8Array(bytes)
}

// 元アプリ同梱のサンプル (personsample.vcf) と同じ形式
const APPLE_SAMPLE = [
  'BEGIN:VCARD',
  'VERSION:3.0',
  'N:宛先;太郎;;;様',
  'ORG:宛先株式会社;',
  'FN:宛先株式会社',
  'item1.ADR;type=WORK;type=pref:;;;宛先の住所をここに表示します;;012-3456;',
  'item1.X-ABADR:ja',
  'END:VCARD',
].join('\r\n')

describe('decodeVCardBytes', () => {
  it('BOMなしのUTF-16BE（元アプリのサンプル形式）を読める', () => {
    expect(decodeVCardBytes(encodeUtf16BE(APPLE_SAMPLE, false))).toBe(APPLE_SAMPLE)
  })

  it('BOM付きUTF-16BEを読める', () => {
    expect(decodeVCardBytes(encodeUtf16BE(APPLE_SAMPLE, true))).toBe(APPLE_SAMPLE)
  })

  it('UTF-8を読める', () => {
    expect(decodeVCardBytes(new TextEncoder().encode(APPLE_SAMPLE))).toBe(APPLE_SAMPLE)
  })

  it('UTF-8として不正ならShift_JISとして読む', () => {
    // 「山田」の Shift_JIS
    const sjis = new Uint8Array([0x4e, 0x3a, 0x8e, 0x52, 0x93, 0x63])
    expect(decodeVCardBytes(sjis)).toBe('N:山田')
  })
})

describe('splitComponents', () => {
  it('エスケープされた区切りと改行を扱う', () => {
    expect(splitComponents('a\\;b;c\\nd;\\\\')).toEqual(['a;b', 'c\nd', '\\'])
  })
})

describe('normalizeLabel', () => {
  it('Appleの定型ラベルを日本語にする', () => {
    expect(normalizeLabel('_$!<Spouse>!$_')).toBe('配偶者')
    expect(normalizeLabel('home')).toBe('自宅')
    expect(normalizeLabel('妻')).toBe('妻')
  })
})

describe('parseVCards', () => {
  it('Appleのサンプル形式から氏名・敬称・会社・住所を読む', () => {
    const [contact] = parseVCards(APPLE_SAMPLE)
    expect(contact).toMatchObject({
      familyName: '宛先',
      givenName: '太郎',
      honorificSuffix: '様',
      organization: '宛先株式会社',
      isCompany: false,
    })
    expect(contact?.addresses).toEqual([
      {
        label: '勤務先',
        postalCode: '012-3456',
        region: '',
        locality: '宛先の住所をここに表示します',
        street: '',
        country: '',
        preference: 1,
      },
    ])
  })

  it('複数枚・折り返し行・連名・法人カードを読む', () => {
    const text = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      'N:葉書;太郎;;;',
      'item1.ADR;type=HOME:;;千代田1-1-1\\nあおぞらマンショ',
      ' ン 1203号室;千代田区;東京都;100-0001;日本',
      'item2.X-ABRELATEDNAMES:花子',
      'item2.X-ABLabel:_$!<Spouse>!$_',
      'END:VCARD',
      'BEGIN:VCARD',
      'VERSION:3.0',
      'N:;;;;',
      'ORG:株式会社ハガキ商会;総務部',
      'X-ABShowAs:COMPANY',
      'END:VCARD',
    ].join('\n')
    const [person, company] = parseVCards(text)
    expect(person?.addresses[0]?.street).toBe('千代田1-1-1\nあおぞらマンション 1203号室')
    expect(person?.addresses[0]?.label).toBe('自宅')
    expect(person?.relatedNames).toEqual([{ label: '配偶者', value: '花子' }])
    expect(company?.isCompany).toBe(true)
    expect(company?.organization).toBe('株式会社ハガキ商会 総務部')
  })

  it('vCard 2.1 の QUOTED-PRINTABLE（Shift_JIS）を読む', () => {
    const text = [
      'BEGIN:VCARD',
      'VERSION:2.1',
      'N;CHARSET=SHIFT_JIS;ENCODING=QUOTED-PRINTABLE:=8E=52=93=63;=91=BE=98=59',
      'END:VCARD',
    ].join('\r\n')
    const [contact] = parseVCards(text)
    expect(contact?.familyName).toBe('山田')
    expect(contact?.givenName).toBe('太郎')
  })

  it('QUOTED-PRINTABLE のソフト改行の次の行が空白で始まっても「=」を残さない', () => {
    const text = [
      'BEGIN:VCARD',
      'VERSION:2.1',
      'N;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:Yamada;=',
      ' Taro;;;',
      'END:VCARD',
    ].join('\r\n')
    const [contact] = parseVCards(text)
    expect(contact?.familyName).toBe('Yamada')
    expect(contact?.givenName).toBe('Taro')
  })

  it('QUOTED-PRINTABLE のソフト改行で分かれた文字コードをつなげて読む', () => {
    const text = [
      'BEGIN:VCARD',
      'VERSION:2.1',
      // 「山田」の UTF-8 を途中で折り返す
      'N;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:=E5=B1=B1=',
      '=E7=94=B0;;;;',
      'END:VCARD',
    ].join('\r\n')
    const [contact] = parseVCards(text)
    expect(contact?.familyName).toBe('山田')
  })

  it('住所の優先度の順位を読む', () => {
    const text = [
      'BEGIN:VCARD',
      'VERSION:4.0',
      'N:a;b;;;',
      'ADR;PREF=100:;;順位100;;;;',
      'ADR;PREF=1:;;順位1;;;;',
      'ADR;TYPE=home,pref:;;type指定;;;;',
      'ADR:;;指定なし;;;;',
      'ADR;PREF=abc:;;不正な値;;;;',
      'END:VCARD',
    ].join('\n')
    const [contact] = parseVCards(text)
    expect(contact?.addresses.map((a) => a.preference)).toEqual([100, 1, 1, null, null])
  })

  it('N がなければ FN を使う', () => {
    const [contact] = parseVCards('BEGIN:VCARD\nVERSION:3.0\nFN:名無し\nEND:VCARD')
    expect(contact?.familyName).toBe('名無し')
  })

  it('N がなくても、FN が会社名と同じなら個人名に入れない', () => {
    const [contact] = parseVCards(
      'BEGIN:VCARD\nVERSION:3.0\nN:;;;;\nFN:株式会社ハガキ\nORG:株式会社ハガキ\nEND:VCARD',
    )
    expect(contact).toMatchObject({ familyName: '', givenName: '', organization: '株式会社ハガキ' })
  })

  it('FN と会社名は空白の違いを無視して比べ、部署名があっても会社名の部分と比べる', () => {
    const [spaced, withUnit] = parseVCards(
      [
        'BEGIN:VCARD\nVERSION:3.0\nFN:株式会社 ハガキ\nORG:株式会社ハガキ\nEND:VCARD',
        'BEGIN:VCARD\nVERSION:3.0\nFN:株式会社ハガキ\nORG:株式会社ハガキ;営業部\nEND:VCARD',
      ].join('\n'),
    )
    expect(spaced?.familyName).toBe('')
    expect(withUnit).toMatchObject({ familyName: '', organization: '株式会社ハガキ 営業部' })
  })

  it('FN が会社名と違えば、今までどおり姓に使う', () => {
    const [contact] = parseVCards(
      'BEGIN:VCARD\nVERSION:3.0\nFN:佐藤 太郎\nORG:株式会社ハガキ\nEND:VCARD',
    )
    expect(contact).toMatchObject({ familyName: '佐藤 太郎', organization: '株式会社ハガキ' })
  })
})

describe('pickAddress', () => {
  const [contact] = parseVCards(
    [
      'BEGIN:VCARD',
      'N:a;b;;;',
      'ADR;type=WORK:;;勤務先;;;;',
      'ADR;type=HOME;type=pref:;;自宅;;;;',
      'END:VCARD',
    ].join('\n'),
  )

  it('ラベル指定 → pref → 先頭 の順に選ぶ', () => {
    if (contact === undefined) throw new Error('parse failed')
    expect(pickAddress(contact, '勤務先')?.street).toBe('勤務先')
    expect(pickAddress(contact)?.street).toBe('自宅')
    expect(pickAddress(contact, '存在しない')?.street).toBe('自宅')
  })

  const parseOne = (lines: string[]) => {
    const [parsed] = parseVCards(
      ['BEGIN:VCARD', 'VERSION:4.0', 'N:a;b;;;', ...lines, 'END:VCARD'].join('\n'),
    )
    if (parsed === undefined) throw new Error('parse failed')
    return parsed
  }

  it('PREF の数値が最も小さい住所を選ぶ', () => {
    const parsed = parseOne(['ADR;PREF=100:;;順位100;;;;', 'ADR;PREF=1:;;順位1;;;;'])
    expect(pickAddress(parsed)?.street).toBe('順位1')
  })

  it('順位が同じなら先に登録されている住所を選ぶ', () => {
    const parsed = parseOne(['ADR:;;指定なし;;;;', 'ADR;PREF=5:;;先;;;;', 'ADR;PREF=5:;;後;;;;'])
    expect(pickAddress(parsed)?.street).toBe('先')
  })

  it('優先度の指定がなければ先頭、住所がなければ null', () => {
    expect(pickAddress(parseOne(['ADR:;;先頭;;;;', 'ADR:;;二番目;;;;']))?.street).toBe('先頭')
    expect(pickAddress(parseOne([]))).toBeNull()
  })
})
