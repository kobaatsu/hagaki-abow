import jaconv from 'jaconv'

import { pickAddress } from '@/lib/vcard'

import type { Contact, PostalAddress } from '@/types/Contact'

/** 郵便番号の桁数 */
const ZIP_LENGTH = 7

/**
 * 住所を印刷用の行に分ける。
 * 1 行目は都道府県+市区町村+番地、2 行目以降は建物名など (street の改行で区切られた部分)。
 * 行の中の空白では区切らない。
 */
export const toAddressLines = (address: PostalAddress): string[] => {
  const [firstStreet = '', ...rest] = address.street.split('\n').map((s) => s.trim())
  const line1 = `${address.region}${address.locality}${firstStreet}`.trim()
  return [line1, ...rest].filter((line) => line !== '')
}

/** 連絡先の index 番目の住所を印刷用の行にする。住所がなければ空配列 */
export const formatAddressLines = (person: Contact | null, index = 0): string[] => {
  const address = person?.addresses[index]
  return address ? toAddressLines(address) : []
}

/** 連絡先の index 番目の住所を 1 行の文字列にする (選択肢の表示用) */
export const formatAddressFlat = (person: Contact | null, index = 0): string =>
  formatAddressLines(person, index).join(' ')

/** 連絡先の index 番目の住所の郵便番号。なければ空文字 */
export const pickZip = (person: Contact | null, index = 0): string =>
  person?.addresses[index]?.postalCode ?? ''

/** 印刷に使う住所の初期値の位置。優先度の順位が最も小さいもの → 先頭 の順で選ぶ */
export const preferredAddressIndex = (person: Contact | null): number => {
  if (person === null) return 0
  const address = pickAddress(person)
  return address === null ? 0 : person.addresses.indexOf(address)
}

/**
 * 郵便番号を枠に入れる 7 桁の数字の配列にする。
 * 全角数字やハイフン・〒などの記号を許容し、足りない桁は空文字で埋める。
 */
/** 郵便番号から数字だけを取り出す。全角数字は半角にする */
const zipDigitsOf = (zip: string): string => jaconv.toHan(zip).replace(/\D/g, '')

export const toZipDigits = (zip: string): string[] => {
  const digits = zipDigitsOf(zip)
  return Array.from({ length: ZIP_LENGTH }, (_, i) => digits[i] ?? '')
}

/** 郵便番号が 7 桁そろっているか。全角数字やハイフン・〒などの記号は許容する */
export const isCompleteZip = (zip: string): boolean => zipDigitsOf(zip).length === ZIP_LENGTH
