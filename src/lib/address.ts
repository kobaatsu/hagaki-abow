import type { Contact } from '@/types/Contact'

/**
 * 連絡先の住所を組み立てる。
 * isFlat が true なら 1 行の文字列、false なら [都道府県+市区町村+番地, スペース区切りのあとの住所] の配列を返す。
 * 指定した index の住所がなければ空文字 (配列の場合は空文字の配列) を返す。
 */

export function formatAddress<T extends boolean = false>(
  person: Contact | null,
  index = 0,
  isFlat: T = false as T,
): T extends true ? string : string[] {
  let city = '',
    street = ''
  const address = person?.addresses?.[index]
  if (address) {
    city = `${address.region}${address.locality}`
    street = address?.street
  }
  const flattened = `${city}${street}`
  return (isFlat ? flattened : flattened.split(/\s/)) as T extends true ? string : string[]
}

export const pickZip = (person: Contact | null, index = 0) =>
  person?.addresses?.[index]?.postalCode || ''
