import type { Contact } from '@/types/Contact'

export interface SenderNames {
  familyName: string
  names: string[]
}

/**
 * 送り主の名前を組み立てる
 */

export const generateSenderName = (
  person: Contact | null,
  senderRelatedIndexes?: number[],
): SenderNames => {
  const familyName = person?.familyName || ''
  const _names = [person?.givenName ?? []]
  if (senderRelatedIndexes?.length && person?.relatedNames?.length) {
    senderRelatedIndexes.forEach((i) => _names.push(person?.relatedNames[i]?.value ?? []))
  }
  const names = _names.flatMap((n) => n)
  return {
    familyName,
    names,
  }
}
