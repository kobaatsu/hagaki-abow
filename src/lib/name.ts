import type { Contact } from '@/types/Contact'
import type { PersonName } from '@/types/Name'

/**
 * 連名の名前を姓と名に分ける。主となる人と同じ姓なら姓を空にする。
 * - 「斉藤 さくら」「斉藤さくら」(本人が斉藤) → 姓なし・名「さくら」
 * - 「山田 花子」(本人が斉藤) → 姓「山田」・名「花子」
 * - 空白で区切られておらず本人の姓で始まらない「山田花子」は、姓と名の境目が分からないため名として扱う
 * - 取り除くと何も残らない「斉藤」は名として扱う
 */
export const splitRelatedName = (value: string, familyName: string): PersonName => {
  const trimmed = value.trim()
  const parts = trimmed.split(/\s+/)
  if (parts.length >= 2) {
    const [family = '', ...given] = parts
    return { familyName: family === familyName ? '' : family, givenName: given.join('') }
  }
  const rest = trimmed.slice(familyName.length)
  if (familyName !== '' && trimmed.startsWith(familyName) && rest !== '') {
    return { familyName: '', givenName: rest }
  }
  return { familyName: '', givenName: trimmed }
}

/**
 * 名前を行ごとに組み立てる (差出人・宛先で共通)。
 * 先頭は本人、以降は選択した連名 (vCard 上の並び順)。
 */
export const generateNames = (
  person: Contact | null,
  relatedIndexes: number[] = [],
): PersonName[] => {
  if (person === null) return []
  const related = [...new Set(relatedIndexes)]
    .sort((a, b) => a - b)
    .map((i) => person.relatedNames[i]?.value ?? '')
    .filter((value) => value.trim() !== '')
    .map((value) => splitRelatedName(value, person.familyName))
  // 個人名がない会社だけの連絡先は、会社名を本人の行に出す
  const self: PersonName =
    person.familyName === '' && person.givenName === ''
      ? { familyName: person.organization, givenName: '' }
      : { familyName: person.familyName, givenName: person.givenName }
  // 名が空でも姓を表示するため、本人の行は必ず残す
  return [self, ...related]
}

/** 法人として扱うか。法人カード (X-ABShowAs:COMPANY) か、個人名がない場合 */
export const isCompanyContact = (person: Contact): boolean =>
  person.isCompany || (person.familyName === '' && person.givenName === '')

/** 一覧やタイトルに出す名前。法人として扱う場合は会社名 */
export const displayName = (person: Contact | null): string => {
  if (person === null) return ''
  if (isCompanyContact(person)) return person.organization
  return [person.familyName, person.givenName].filter((s) => s !== '').join(' ')
}
