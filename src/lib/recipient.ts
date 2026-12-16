/** 宛先の宛名データの組み立てと、一覧への追加。 */

import { formatAddressLines, isCompleteZip, pickZip, preferredAddressIndex } from '@/lib/address'
import { displayName, generateNames, isCompanyContact } from '@/lib/name'

import type { Contact } from '@/types/Contact'
import type { Message } from '@/types/Message'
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
export const buildRecipientAtena = (
  contact: Contact,
  relatedNameIndexes: number[] = [],
): RecipientAtena => {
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
    names: generateNames(contact, relatedNameIndexes),
    honorific: contact.honorificSuffix !== '' ? contact.honorificSuffix : PERSON_HONORIFIC,
  }
}

/** 印刷に使う住所の郵便番号 (7 桁)・住所・宛名がそろっているか */
export const hasCompleteAtena = (contact: Contact): boolean => {
  const atena = buildRecipientAtena(contact)
  return isCompleteZip(atena.zip) && atena.address.length > 0 && displayName(contact) !== ''
}

/** 宛名がそろっている連絡先と、そろっていないため読み込まない連絡先に分ける (順序は保つ) */
export const partitionByAtena = (
  contacts: Contact[],
): { accepted: Contact[]; rejected: Contact[] } => {
  const accepted: Contact[] = []
  const rejected: Contact[] = []
  for (const contact of contacts) (hasCompleteAtena(contact) ? accepted : rejected).push(contact)
  return { accepted, rejected }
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
    added.push({ id: nextId, contact, checked: true, relatedNameIndexes: [] })
    nextId += 1
  }
  return { recipients: [...current, ...added], added: added.length, duplicated }
}

/**
 * 宛先を読み込んだ結果のメッセージ。
 * @param added 一覧に追加した件数
 * @param duplicated すでに一覧にあったため追加しなかった件数
 * @param rejected 郵便番号・住所・宛名がそろわず読み込まなかった件数
 */
export const loadResultMessage = (added: number, duplicated: number, rejected: number): Message => {
  const notes = [
    duplicated > 0 ? `一覧にある ${duplicated} 件は除きました` : '',
    rejected > 0 ? `${rejected} 件は郵便番号・住所・宛名が足りないため読み込みませんでした` : '',
  ].filter((note) => note !== '')
  const detail = notes.length > 0 ? `（${notes.join('。')}）` : ''
  if (added > 0) return { type: 'success', text: `${added} 件の宛先を読み込みました${detail}` }
  if (rejected > 0) {
    return {
      type: 'warning',
      text: `宛先を読み込めませんでした${detail}`,
    }
  }
  return { type: 'info', text: 'すでに読み込み済みの宛先です' }
}
