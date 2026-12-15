import { describe, expect, it } from 'vite-plus/test'

import { flushPromises, mount } from '@vue/test-utils'
import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'

import RecipientSelect from '../RecipientSelect.vue'

import type { Contact } from '@/types/Contact'
import type { RecipientEntry } from '@/types/Recipient'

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

const entries: RecipientEntry[] = [
  { id: 0, contact: contact('佐藤'), checked: true },
  { id: 1, contact: contact('鈴木'), checked: false },
]

const mountRecipientSelect = (recipients: RecipientEntry[] = [], currentId: number | null = null) =>
  mount(RecipientSelect, {
    props: { recipients, currentId },
    global: { plugins: [createVuetify({ components, directives })] },
  })

const dropFiles = async (wrapper: ReturnType<typeof mountRecipientSelect>, files: File[]) => {
  const input = wrapper.find('input[type="file"]')
  Object.defineProperty(input.element, 'files', { value: files })
  await input.trigger('change')
  await flushPromises()
}

const vcard = (...names: string[]): string =>
  names.map((n) => `BEGIN:VCARD\nVERSION:3.0\nN:${n};太郎;;;\nEND:VCARD`).join('\n')

const findButton = (wrapper: ReturnType<typeof mountRecipientSelect>, label: string) =>
  wrapper.findAll('button').find((b) => b.text().includes(label))

describe('RecipientSelect', () => {
  it('複数のファイルから読み込んだ連絡先をまとめて渡す', async () => {
    const wrapper = mountRecipientSelect()
    await dropFiles(wrapper, [
      new File([vcard('佐藤', '鈴木')], 'a.vcf', { type: 'text/vcard' }),
      new File([vcard('田中')], 'b.vcf', { type: 'text/vcard' }),
    ])
    expect(wrapper.emitted('load')?.[0]?.[0]).toMatchObject([
      { familyName: '佐藤' },
      { familyName: '鈴木' },
      { familyName: '田中' },
    ])
  })

  it('vCard が見つからないファイルはエラーを伝え、読めたファイルの連絡先だけ渡す', async () => {
    const wrapper = mountRecipientSelect()
    await dropFiles(wrapper, [
      new File(['hello'], 'memo.txt', { type: 'text/plain' }),
      new File([vcard('佐藤')], 'a.vcf', { type: 'text/vcard' }),
    ])
    expect(wrapper.emitted('loadError')?.[0]?.[0]).toContain('memo.txt')
    expect(wrapper.emitted('load')).toHaveLength(1)
  })

  it('どのファイルからも読み込めなければ連絡先を渡さない', async () => {
    const wrapper = mountRecipientSelect()
    await dropFiles(wrapper, [new File(['hello'], 'memo.txt', { type: 'text/plain' })])
    expect(wrapper.emitted('load')).toBeUndefined()
  })

  it('一覧と印刷する件数を表示する', () => {
    const wrapper = mountRecipientSelect(entries)
    expect(wrapper.text()).toContain('2 件中 1 件を印刷')
    expect(wrapper.text()).toContain('佐藤 太郎')
    expect(wrapper.text()).toContain('鈴木 太郎')
  })

  it('宛先を押すとプレビューする宛先にする', async () => {
    const wrapper = mountRecipientSelect(entries, 0)
    const items = wrapper.findAll('.v-list-item')
    await items[1]?.trigger('click')
    expect(wrapper.emitted('update:currentId')?.[0]).toEqual([1])
  })

  it('チェックで印刷対象を切り替え、プレビューする宛先は変えない', async () => {
    const wrapper = mountRecipientSelect(entries, 0)
    const checkbox = wrapper.findAll('input[type="checkbox"]')[1]
    await checkbox?.setValue(true)
    expect(wrapper.emitted('update:recipients')?.[0]?.[0]).toMatchObject([
      { id: 0, checked: true },
      { id: 1, checked: true },
    ])
    expect(wrapper.emitted('update:currentId')).toBeUndefined()
  })

  it('すべて選択・すべて解除', async () => {
    const wrapper = mountRecipientSelect(entries)
    await findButton(wrapper, 'すべて解除')?.trigger('click')
    expect(wrapper.emitted('update:recipients')?.[0]?.[0]).toMatchObject([
      { checked: false },
      { checked: false },
    ])
    await findButton(wrapper, 'すべて選択')?.trigger('click')
    expect(wrapper.emitted('update:recipients')?.[1]?.[0]).toMatchObject([
      { checked: true },
      { checked: true },
    ])
  })

  it('一覧をクリアを押すとクリアを依頼する', async () => {
    const wrapper = mountRecipientSelect(entries)
    await findButton(wrapper, '一覧をクリア')?.trigger('click')
    expect(wrapper.emitted('clear')).toHaveLength(1)
  })

  it('宛先がなければ一覧を表示しない', () => {
    const wrapper = mountRecipientSelect()
    expect(findButton(wrapper, '一覧をクリア')).toBeUndefined()
  })
})
