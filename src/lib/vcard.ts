/**
 * vCard (2.1 / 3.0 / 4.0) パーサ。宛名印刷に必要な項目だけを読む。
 *
 * 対応しているもの:
 * - 文字コード: UTF-8 / UTF-16(BE/LE, BOM有無) / Shift_JIS の自動判定
 * - 行の折り返し (継続行が空白で始まる形式)
 * - QUOTED-PRINTABLE と CHARSET パラメータ (vCard 2.1)
 * - Apple 連絡先のグループ (item1.ADR / item1.X-ABLabel など)
 */

import type { Contact, PostalAddress } from '@/types/Contact'

interface VCardProperty {
  group: string | null
  name: string
  params: Map<string, string[]>
  value: string
}

/** バイト列の文字コードを推定して文字列にする */
export const decodeVCardBytes = (bytes: Uint8Array): string => {
  const b0 = bytes[0]
  const b1 = bytes[1]
  if (b0 === 0xfe && b1 === 0xff) return new TextDecoder('utf-16be').decode(bytes.subarray(2))
  if (b0 === 0xff && b1 === 0xfe) return new TextDecoder('utf-16le').decode(bytes.subarray(2))
  if (b0 === 0xef && b1 === 0xbb && bytes[2] === 0xbf) {
    return new TextDecoder('utf-8').decode(bytes.subarray(3))
  }
  // BOM なし UTF-16: "BEGIN" の各文字の上位バイトが 0 になる
  if (b0 === 0x00 && b1 !== 0x00) return new TextDecoder('utf-16be').decode(bytes)
  if (b0 !== 0x00 && b1 === 0x00) return new TextDecoder('utf-16le').decode(bytes)
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder('shift_jis').decode(bytes)
  }
}

/**
 * 行の折り返しを解除する。QUOTED-PRINTABLE のソフト改行 (行末 =) も連結する。
 * ソフト改行を先に判定する。次の行が空白で始まっていても、その空白は値の一部として残す。
 */
const unfoldLines = (text: string): string[] => {
  const rawLines = text.split(/\r\n|\r|\n/)
  const lines: string[] = []
  for (const raw of rawLines) {
    const last = lines.length - 1
    const prev = lines[last]
    if (prev !== undefined && /QUOTED-PRINTABLE/i.test(prev) && prev.endsWith('=')) {
      lines[last] = prev.slice(0, -1) + raw
    } else if (prev !== undefined && /^[ \t]/.test(raw)) {
      lines[last] = prev + raw.slice(1)
    } else {
      lines.push(raw)
    }
  }
  return lines.filter((line) => line.trim() !== '')
}

/** 引用符の外にある最初の区切り文字の位置 */
const indexOfUnquoted = (text: string, char: string): number => {
  let quoted = false
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i]
    if (c === '"') quoted = !quoted
    else if (c === char && !quoted) return i
  }
  return -1
}

const parsePropertyLine = (line: string): VCardProperty | null => {
  const colon = indexOfUnquoted(line, ':')
  if (colon < 0) return null
  const head = line.slice(0, colon)
  const value = line.slice(colon + 1)
  const [nameWithGroup = '', ...paramParts] = head.split(';')
  const dot = nameWithGroup.indexOf('.')
  const group = dot >= 0 ? nameWithGroup.slice(0, dot) : null
  const name = (dot >= 0 ? nameWithGroup.slice(dot + 1) : nameWithGroup).toUpperCase()

  const params = new Map<string, string[]>()
  for (const part of paramParts) {
    const eq = part.indexOf('=')
    // vCard 2.1 では "WORK" のように値だけが書かれることがある
    const key = (eq >= 0 ? part.slice(0, eq) : 'TYPE').toUpperCase()
    const rawValues = eq >= 0 ? part.slice(eq + 1) : part
    const values = rawValues
      .split(',')
      .map((v) => v.replace(/^"|"$/g, '').toLowerCase())
      .filter((v) => v !== '')
    params.set(key, [...(params.get(key) ?? []), ...values])
  }
  return { group, name, params, value }
}

const decodeQuotedPrintable = (value: string, charset: string): string => {
  const bytes: number[] = []
  for (let i = 0; i < value.length; i += 1) {
    const c = value[i]
    const hex = value.slice(i + 1, i + 3)
    if (c === '=' && /^[0-9A-Fa-f]{2}$/.test(hex)) {
      bytes.push(parseInt(hex, 16))
      i += 2
    } else {
      bytes.push(value.charCodeAt(i) & 0xff)
    }
  }
  try {
    return new TextDecoder(charset).decode(new Uint8Array(bytes))
  } catch {
    return new TextDecoder('utf-8').decode(new Uint8Array(bytes))
  }
}

/** 値の取り出し。エンコーディングを解除する */
const decodedValue = (prop: VCardProperty): string => {
  const encoding = prop.params.get('ENCODING') ?? []
  if (encoding.includes('quoted-printable')) {
    const charset = prop.params.get('CHARSET')?.[0] ?? 'utf-8'
    return decodeQuotedPrintable(prop.value, charset)
  }
  return prop.value
}

/** エスケープされていない ; で分割し、各要素のエスケープを解除する */
export const splitComponents = (value: string): string[] => {
  const parts: string[] = []
  let current = ''
  for (let i = 0; i < value.length; i += 1) {
    const c = value[i]
    if (c === '\\' && i + 1 < value.length) {
      const next = value[i + 1] ?? ''
      current += next === 'n' || next === 'N' ? '\n' : next
      i += 1
    } else if (c === ';') {
      parts.push(current)
      current = ''
    } else {
      current += value.charAt(i)
    }
  }
  parts.push(current)
  return parts
}

const unescapeText = (value: string): string => splitComponents(value).join(';')

/** Apple 連絡先の定型ラベル (_$!<Home>!$_ 形式) を日本語にする */
const APPLE_LABELS: Record<string, string> = {
  home: '自宅',
  work: '勤務先',
  other: 'その他',
  spouse: '配偶者',
  partner: 'パートナー',
  child: '子',
  father: '父',
  mother: '母',
  parent: '親',
  brother: '兄弟',
  sister: '姉妹',
  friend: '友人',
  assistant: 'アシスタント',
  manager: '上司',
}

export const normalizeLabel = (raw: string): string => {
  const match = /^_\$!<(.+)>!\$_$/.exec(raw)
  const key = (match?.[1] ?? raw).trim()
  return APPLE_LABELS[key.toLowerCase()] ?? key
}

const labelOf = (prop: VCardProperty, groupLabels: Map<string, string>): string => {
  if (prop.group !== null) {
    const custom = groupLabels.get(prop.group)
    if (custom !== undefined) return normalizeLabel(custom)
  }
  const types = (prop.params.get('TYPE') ?? []).filter(
    (t) => !['pref', 'internet', 'voice', 'x400'].includes(t),
  )
  const first = types[0]
  return first === undefined ? '' : normalizeLabel(first)
}

/** vCard 4.0 の PREF が取りうる範囲 */
const PREF_MIN = 1
const PREF_MAX = 100

/**
 * 優先度の順位を読む。小さいほど優先する。
 * PREF=n (vCard 4.0) と TYPE=pref (3.0 以前、順位は 1 とみなす) の両方があれば小さい方を使う。
 */
const preferenceOf = (prop: VCardProperty): number | null => {
  const ranks = (prop.params.get('PREF') ?? [])
    .map((v) => Number(v))
    .filter((n) => Number.isInteger(n) && n >= PREF_MIN && n <= PREF_MAX)
  if ((prop.params.get('TYPE') ?? []).includes('pref')) ranks.push(PREF_MIN)
  return ranks.length === 0 ? null : Math.min(...ranks)
}

/** 空白の違いを無視して、name が candidates のどれかと同じか */
const isSameName = (name: string, candidates: string[]): boolean => {
  const key = (s: string): string => s.replace(/\s+/g, '')
  return candidates.some((candidate) => candidate !== '' && key(candidate) === key(name))
}

const buildContact = (props: VCardProperty[]): Contact => {
  const groupLabels = new Map<string, string>()
  for (const p of props) {
    if (p.name === 'X-ABLABEL' && p.group !== null) {
      groupLabels.set(p.group, unescapeText(decodedValue(p)))
    }
  }

  const contact: Contact = {
    familyName: '',
    givenName: '',
    honorificSuffix: '',
    organization: '',
    isCompany: false,
    addresses: [],
    emails: [],
    relatedNames: [],
  }
  let formattedName = ''
  /** ORG の先頭の要素 (会社名。2 つ目以降は部署名) */
  let companyName = ''

  for (const p of props) {
    const value = decodedValue(p)
    switch (p.name) {
      case 'N': {
        const [family = '', given = '', , , suffix = ''] = splitComponents(value)
        contact.familyName = family.trim()
        contact.givenName = given.trim()
        contact.honorificSuffix = suffix.trim()
        break
      }
      case 'FN':
        formattedName = unescapeText(value).trim()
        break
      case 'ORG': {
        const units = splitComponents(value)
          .map((s) => s.trim())
          .filter((s) => s !== '')
        contact.organization = units.join(' ')
        companyName = units[0] ?? ''
        break
      }
      case 'X-ABSHOWAS':
        contact.isCompany = value.trim().toUpperCase() === 'COMPANY'
        break
      case 'ADR': {
        const [
          ,
          extended = '',
          street = '',
          locality = '',
          region = '',
          postalCode = '',
          country = '',
        ] = splitComponents(value)
        const address: PostalAddress = {
          label: labelOf(p, groupLabels),
          postalCode: postalCode.trim(),
          region: region.trim(),
          locality: locality.trim(),
          street: [street.trim(), extended.trim()].filter((s) => s !== '').join('\n'),
          country: country.trim(),
          preference: preferenceOf(p),
        }
        contact.addresses.push(address)
        break
      }
      case 'EMAIL':
        contact.emails.push({ label: labelOf(p, groupLabels), value: unescapeText(value).trim() })
        break
      case 'X-ABRELATEDNAMES':
        contact.relatedNames.push({
          label: labelOf(p, groupLabels),
          value: unescapeText(value).trim(),
        })
        break
      default:
        break
    }
  }

  // N がない場合は FN を姓として使う。ただし FN が会社名と同じなら、会社だけの連絡先なので
  // 個人名は空のままにする (X-ABShowAs がなくても法人として扱い「御中」を付けるため)
  if (
    contact.familyName === '' &&
    contact.givenName === '' &&
    formattedName !== '' &&
    !isSameName(formattedName, [contact.organization, companyName])
  ) {
    contact.familyName = formattedName
  }
  return contact
}

/** vCard テキスト（複数枚を含んでよい）を連絡先の配列にする */
export const parseVCards = (text: string): Contact[] => {
  const contacts: Contact[] = []
  let current: VCardProperty[] | null = null
  for (const line of unfoldLines(text)) {
    const upper = line.trim().toUpperCase()
    if (upper === 'BEGIN:VCARD') {
      current = []
    } else if (upper === 'END:VCARD') {
      if (current !== null) contacts.push(buildContact(current))
      current = null
    } else if (current !== null) {
      const prop = parsePropertyLine(line)
      if (prop !== null) current.push(prop)
    }
  }
  return contacts
}

/**
 * 印刷に使う住所を選ぶ。優先ラベル → 優先度の順位が最も小さいもの → 先頭 の順。
 * 順位が同じなら先に登録されている方を選ぶ。
 */
export const pickAddress = (
  contact: Contact,
  preferredLabel: string | null = null,
): PostalAddress | null => {
  const byLabel =
    preferredLabel === null ? undefined : contact.addresses.find((a) => a.label === preferredLabel)
  if (byLabel !== undefined) return byLabel
  const rank = (a: PostalAddress): number => a.preference ?? Number.POSITIVE_INFINITY
  const byPreference = contact.addresses
    .filter((a) => a.preference !== null)
    .reduce<PostalAddress | undefined>(
      (best, a) => (best === undefined || rank(a) < rank(best) ? a : best),
      undefined,
    )
  return byPreference ?? contact.addresses[0] ?? null
}
