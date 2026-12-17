import { describe, expect, it } from 'vite-plus/test'

import { flushPromises, mount } from '@vue/test-utils'
import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'

import SenderInfo from '../SenderInfo.vue'

import type { Contact } from '@/types/Contact'

const VCARD = ['BEGIN:VCARD', 'VERSION:3.0', 'N:佐藤;一郎;;;', 'END:VCARD'].join('\n')
const OTHER_VCARD = ['BEGIN:VCARD', 'VERSION:3.0', 'N:山田;花子;;;', 'END:VCARD'].join('\n')

const contact: Contact = {
  familyName: '佐藤',
  givenName: '一郎',
  honorificSuffix: '',
  organization: '',
  isCompany: false,
  addresses: [],
  emails: [],
  relatedNames: [],
}

const mountSenderInfo = (props: { sender: Contact | null; senderVCard: string | null }) =>
  mount(SenderInfo, {
    props: {
      ...props,
      messages: [],
      printSender: true,
      printSenderOrg: false,
      senderAddressIndex: 0,
      senderRelatedIndexes: [],
      senderEmailIndex: 0,
      showQr: false,
    },
    global: { plugins: [createVuetify({ components, directives })] },
  })

const findDeleteButton = (wrapper: ReturnType<typeof mountSenderInfo>) =>
  wrapper.findAll('button').find((b) => b.text().includes('保存した差出人を削除'))

/** 読み込みが終わるタイミングをテストから決められるファイル */
const deferredFile = (text: string) => {
  const file = new File([text], 'sender.vcf', { type: 'text/vcard' })
  let resolve: () => void = () => {}
  const ready = new Promise<void>((r) => {
    resolve = r
  })
  const bytes = new TextEncoder().encode(text).buffer
  Object.defineProperty(file, 'arrayBuffer', {
    value: async () => {
      await ready
      return bytes
    },
  })
  return { file, resolve }
}

describe('SenderInfo', () => {
  it('保存した差出人があれば削除ボタンを表示し、押すと削除を依頼する', async () => {
    const wrapper = mountSenderInfo({ sender: contact, senderVCard: VCARD })
    const button = findDeleteButton(wrapper)
    expect(button).toBeDefined()
    await button?.trigger('click')
    expect(wrapper.emitted('removeSender')).toHaveLength(1)
  })

  it('保存値が vCard として読めなくても削除ボタンを表示する', () => {
    const wrapper = mountSenderInfo({ sender: null, senderVCard: '[object Object]' })
    expect(findDeleteButton(wrapper)).toBeDefined()
  })

  it('保存した差出人がなければ削除ボタンを表示しない', () => {
    const wrapper = mountSenderInfo({ sender: null, senderVCard: null })
    expect(findDeleteButton(wrapper)).toBeUndefined()
  })

  it('読み込み中に削除したら、読み込みが終わっても差出人を保存し直さない', async () => {
    const wrapper = mountSenderInfo({ sender: contact, senderVCard: VCARD })
    const { file, resolve } = deferredFile(OTHER_VCARD)

    const input = wrapper.find('input[type="file"]')
    Object.defineProperty(input.element, 'files', { value: [file] })
    await input.trigger('change')

    await findDeleteButton(wrapper)?.trigger('click')
    resolve()
    await flushPromises()

    expect(wrapper.emitted('removeSender')).toHaveLength(1)
    expect(wrapper.emitted('update:senderVCard')).toBeUndefined()
  })

  it('削除しなければ、読み込んだ vCard のテキストを保存する', async () => {
    const wrapper = mountSenderInfo({ sender: null, senderVCard: null })
    const { file, resolve } = deferredFile(OTHER_VCARD)

    const input = wrapper.find('input[type="file"]')
    Object.defineProperty(input.element, 'files', { value: [file] })
    await input.trigger('change')

    resolve()
    await flushPromises()

    expect(wrapper.emitted('update:senderVCard')?.[0]).toEqual([OTHER_VCARD])
  })
})
