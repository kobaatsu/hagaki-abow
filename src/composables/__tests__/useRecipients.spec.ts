import { afterEach, describe, expect, it } from 'vite-plus/test'
import { effectScope } from 'vue'

import { useRecipients } from '../useRecipients'

import type { Contact } from '@/types/Contact'

const contact = (familyName: string): Contact => ({
  familyName,
  givenName: '太郎',
  honorificSuffix: '',
  organization: '',
  isCompany: false,
  addresses: [],
  emails: [],
  relatedNames: [],
})

const scopes: ReturnType<typeof effectScope>[] = []
const setup = () => {
  const scope = effectScope()
  scopes.push(scope)
  const result = scope.run(() => useRecipients())
  if (result === undefined) throw new Error('setup failed')
  return result
}

afterEach(() => {
  scopes.splice(0).forEach((scope) => scope.stop())
})

/** beforeunload を発生させ、ページを離れる前の確認が出るか (preventDefault されたか) を返す */
const confirmsBeforeUnload = (): boolean => {
  const event = new Event('beforeunload', { cancelable: true })
  window.dispatchEvent(event)
  return event.defaultPrevented
}

describe('useRecipients', () => {
  it('最初に読み込んだときは先頭の宛先をプレビューする', () => {
    const { add, current } = setup()
    expect(current.value).toBeNull()
    expect(add([contact('佐藤'), contact('鈴木')])).toEqual({ added: 2, duplicated: 0 })
    expect(current.value?.contact.familyName).toBe('佐藤')
  })

  it('追加で読み込んでも、プレビュー中の宛先は変えない', () => {
    const { add, current, currentId, recipients } = setup()
    add([contact('佐藤'), contact('鈴木')])
    currentId.value = recipients.value[1]?.id ?? null
    add([contact('田中')])
    expect(current.value?.contact.familyName).toBe('鈴木')
    expect(recipients.value).toHaveLength(3)
  })

  it('clear で一覧とプレビュー中の宛先を空にする', () => {
    const { add, clear, current, recipients } = setup()
    add([contact('佐藤')])
    clear()
    expect(recipients.value).toEqual([])
    expect(current.value).toBeNull()
  })

  it('宛先を読み込んでいる間だけ、ページを離れる前に確認を出す', () => {
    const { add, clear } = setup()
    expect(confirmsBeforeUnload()).toBe(false)
    add([contact('佐藤')])
    expect(confirmsBeforeUnload()).toBe(true)
    clear()
    expect(confirmsBeforeUnload()).toBe(false)
  })
})
