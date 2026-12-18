import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { effectScope, nextTick } from 'vue'

import { STORAGE_KEY_SENDER_VCARD } from '@/constants'

import { parseSender, useSenderStorage } from '../useSenderStorage'

const VCARD = [
  'BEGIN:VCARD',
  'VERSION:3.0',
  'N:佐藤;一郎;;;',
  'ADR;type=HOME:;;見本町1-2-3;例示市;架空県;987-6543;',
  'END:VCARD',
].join('\n')

/** composable を effect scope の中で使い、テストの終わりに破棄する */
const scopes: ReturnType<typeof effectScope>[] = []
const setup = (onError = vi.fn<(error: unknown) => void>()) => {
  const scope = effectScope()
  scopes.push(scope)
  const result = scope.run(() => useSenderStorage(onError))
  if (result === undefined) throw new Error('setup failed')
  return result
}

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  scopes.splice(0).forEach((scope) => scope.stop())
})

describe('parseSender', () => {
  it('vCard のテキストから先頭の連絡先を読む', () => {
    expect(parseSender(VCARD)?.familyName).toBe('佐藤')
  })

  it('空・null・vCard でないテキストは null', () => {
    expect(parseSender(null)).toBeNull()
    expect(parseSender('')).toBeNull()
    expect(parseSender('[object Object]')).toBeNull()
    expect(parseSender('{"familyName":"佐藤"}')).toBeNull()
  })
})

describe('useSenderStorage', () => {
  it('保存がなければ差出人は null で、localStorage にも書き込まない', () => {
    const { sender } = setup()
    expect(sender.value).toBeNull()
    expect(localStorage.getItem(STORAGE_KEY_SENDER_VCARD)).toBeNull()
  })

  it('保存した vCard のテキストから差出人を復元する', () => {
    localStorage.setItem(STORAGE_KEY_SENDER_VCARD, VCARD)
    const { sender } = setup()
    expect(sender.value?.familyName).toBe('佐藤')
    expect(sender.value?.addresses[0]?.postalCode).toBe('987-6543')
  })

  it('vCard として読めない保存値なら差出人は null（画面は落ちない）', () => {
    localStorage.setItem(STORAGE_KEY_SENDER_VCARD, '[object Object]')
    const { sender } = setup()
    expect(sender.value).toBeNull()
  })

  it('テキストを入れると vCard の元のテキストのまま保存する', async () => {
    const { senderVCard, sender } = setup()
    senderVCard.value = VCARD
    await nextTick()
    expect(localStorage.getItem(STORAGE_KEY_SENDER_VCARD)).toBe(VCARD)
    expect(sender.value?.givenName).toBe('一郎')
  })

  it('null を入れると localStorage から削除する', async () => {
    localStorage.setItem(STORAGE_KEY_SENDER_VCARD, VCARD)
    const { senderVCard, sender } = setup()
    senderVCard.value = null
    await nextTick()
    expect(localStorage.getItem(STORAGE_KEY_SENDER_VCARD)).toBeNull()
    expect(sender.value).toBeNull()
  })

  it('別のタブで削除されたら差出人を消す', async () => {
    localStorage.setItem(STORAGE_KEY_SENDER_VCARD, VCARD)
    const { sender } = setup()
    localStorage.removeItem(STORAGE_KEY_SENDER_VCARD)
    window.dispatchEvent(
      new StorageEvent('storage', {
        key: STORAGE_KEY_SENDER_VCARD,
        oldValue: VCARD,
        newValue: null,
        storageArea: localStorage,
      }),
    )
    await nextTick()
    expect(sender.value).toBeNull()
  })

  it('remove() は localStorage から削除し、成功したら true を返す', async () => {
    localStorage.setItem(STORAGE_KEY_SENDER_VCARD, VCARD)
    const { senderVCard, sender, remove } = setup()
    expect(remove()).toBe(true)
    await nextTick()
    expect(localStorage.getItem(STORAGE_KEY_SENDER_VCARD)).toBeNull()
    expect(senderVCard.value).toBeNull()
    expect(sender.value).toBeNull()
  })

  it('remove() は vCard として読めない保存値も削除する', () => {
    localStorage.setItem(STORAGE_KEY_SENDER_VCARD, '[object Object]')
    const { senderVCard, remove } = setup()
    expect(remove()).toBe(true)
    expect(senderVCard.value).toBeNull()
    expect(localStorage.getItem(STORAGE_KEY_SENDER_VCARD)).toBeNull()
  })

  it('remove() が失敗したら false を返し、画面の状態も残す', async () => {
    localStorage.setItem(STORAGE_KEY_SENDER_VCARD, VCARD)
    const { senderVCard, sender, remove } = setup()
    const spy = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('SecurityError')
    })
    try {
      expect(remove()).toBe(false)
      await nextTick()
    } finally {
      spy.mockRestore()
    }
    expect(localStorage.getItem(STORAGE_KEY_SENDER_VCARD)).toBe(VCARD)
    expect(senderVCard.value).toBe(VCARD)
    expect(sender.value?.familyName).toBe('佐藤')
  })

  it('保存に失敗したら onError を呼ぶ', async () => {
    const onError = vi.fn<(error: unknown) => void>()
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError')
    })
    try {
      const { senderVCard } = setup(onError)
      senderVCard.value = VCARD
      await nextTick()
      expect(onError).toHaveBeenCalled()
    } finally {
      spy.mockRestore()
    }
  })
})
