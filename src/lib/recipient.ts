/** 宛先の宛名データの組み立てと、一覧への追加。 */

import { formatAddressLines, pickZip, preferredAddressIndex } from '@/lib/address'
import { generateNames, isCompanyContact } from '@/lib/name'

import type { Contact } from '@/types/Contact'
import type { RecipientAtena, RecipientEntry } from '@/types/Recipient'

/** 個人の敬称の初期値 */
export const PERSON_HONORIFIC = '様'
/** 法人の敬称の初期値 */
export const COMPANY_HONORIFIC = '御中'

/**
 * 宛先の宛名データを作る。
 * - 住所は優先度の順位が最も小さいもの (なければ先頭)
 * - 個人は本人の名前に「様」。アドレスブックで敬称が指定されていればそちらを優先する
 * - 法人として扱う場合は会社名に「御中」
 */
export const buildRecipientAtena = (contact: Contact): RecipientAtena => {
  const index = preferredAddressIndex(contact)
  const zip = pickZip(contact, index)
  const address = formatAddressLines(contact, index)
  if (isCompanyContact(contact)) {
    return {
      zip,
      address,
      names: [{ familyName: contact.organization, givenName: '' }],
      honorific: COMPANY_HONORIFIC,
    }
  }
  return {
    zip,
    address,
    names: generateNames(contact),
    honorific: contact.honorificSuffix !== '' ? contact.honorificSuffix : PERSON_HONORIFIC,
  }
}

/** 同じ連絡先かを判定するためのキー。vCard に UID がないため、読み込んだ内容全体で比べる */
const contactKey = (contact: Contact): string => JSON.stringify(contact)

export interface AppendResult {
  recipients: RecipientEntry[]
  /** 追加した件数 */
  added: number
  /** すでに一覧にあったため追加しなかった件数 */
  duplicated: number
}

/**
 * 一覧の末尾に連絡先を追加する。追加した宛先は印刷対象にする。
 * 一覧にある連絡先と内容が同じものは追加しない (同じファイルを二度読み込んだ場合など)。
 */
export const appendRecipients = (current: RecipientEntry[], contacts: Contact[]): AppendResult => {
  const keys = new Set(current.map((r) => contactKey(r.contact)))
  let nextId = Math.max(-1, ...current.map((r) => r.id)) + 1
  const added: RecipientEntry[] = []
  let duplicated = 0
  for (const contact of contacts) {
    const key = contactKey(contact)
    if (keys.has(key)) {
      duplicated += 1
      continue
    }
    keys.add(key)
    added.push({ id: nextId, contact, checked: true })
    nextId += 1
  }
  return { recipients: [...current, ...added], added: added.length, duplicated }
}
