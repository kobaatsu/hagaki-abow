import { afterEach, describe, expect, it } from 'vite-plus/test'

import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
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

// body に付けたコンポーネントとダイアログを、テストごとに片付ける
enableAutoUnmount(afterEach)

const mountRecipientSelect = (recipients: RecipientEntry[] = [], currentId: number | null = null) =>
  mount(RecipientSelect, {
    props: { recipients, currentId },
    // v-dialog は body へ teleport するため、body に付けて document から探す
    attachTo: document.body,
    global: { plugins: [createVuetify({ components, directives })] },
  })

/** arrayBuffer() の完了をテストから操作できるファイル (読み込みの途中の状態を作る) */
const deferredFile = (text: string, name: string) => {
  const file = new File([text], name)
  const buffer = file.arrayBuffer()
  let resolve: () => void = () => {}
  let reject: (error: Error) => void = () => {}
  const gate = new Promise<void>((res, rej) => {
    resolve = res
    reject = rej
  })
  Object.defineProperty(file, 'arrayBuffer', { value: async () => gate.then(() => buffer) })
  return { file, resolve: () => resolve(), reject: (error: Error) => reject(error) }
}

const findButton = (wrapper: ReturnType<typeof mountRecipientSelect>, label: string) =>
  wrapper.findAll('button').find((b) => b.text().includes(label))

/** ダイアログに出た、読み込まなかった連絡先の名前 */
const rejectedNames = (): string[] =>
  [...document.querySelectorAll('.rejected-list li')].map((li) => li.textContent?.trim() ?? '')

/** 「読み込まなかった宛先」のボタンを押して、ダイアログを開く */
const openRejectedDialog = async (
  wrapper: ReturnType<typeof mountRecipientSelect>,
  label: string,
) => {
  const button = findButton(wrapper, label)
  if (button === undefined) throw new Error(`${label} のボタンがありません`)
  await button.trigger('click')
  await flushPromises()
}

/** 読み込み用のダイアログ (先頭の v-dialog) */
const uploadDialog = (wrapper: ReturnType<typeof mountRecipientSelect>) =>
  wrapper.findAllComponents({ name: 'VDialog' })[0]!

const dropFiles = async (wrapper: ReturnType<typeof mountRecipientSelect>, files: File[]) => {
  // jsdom では閉じるアニメーションが終わらず、一度閉じたダイアログはボタンで開き直せない。
  // そのため、ボタンを押したときと同じく v-model の更新で開く (ボタンで開くことは別のテストで確かめる)
  uploadDialog(wrapper).vm.$emit('update:modelValue', true)
  await flushPromises()
  expect(uploadDialog(wrapper).props('modelValue')).toBe(true)
  const input = document.querySelector<HTMLInputElement>('.v-overlay input[type="file"]')
  if (input === null) throw new Error('ファイルの選択欄がありません')
  Object.defineProperty(input, 'files', { value: files, configurable: true })
  input.dispatchEvent(new Event('change'))
  await flushPromises()
}

/** 郵便番号・住所・宛名がそろった vCard */
const vcard = (...names: string[]): string =>
  names
    .map(
      (n) =>
        `BEGIN:VCARD\nVERSION:3.0\nN:${n};太郎;;;\nADR:;;千代田1-1-1;千代田区;東京都;100-0001;\nEND:VCARD`,
    )
    .join('\n')

/** 郵便番号のない vCard */
const vcardWithoutZip = (name: string): string =>
  `BEGIN:VCARD\nVERSION:3.0\nN:${name};花子;;;\nADR:;;千代田1-1-1;千代田区;東京都;;\nEND:VCARD`

/** 住所のない vCard */
const vcardWithoutAddress = (name: string): string =>
  `BEGIN:VCARD\nVERSION:3.0\nN:${name};次郎;;;\nEND:VCARD`

describe('RecipientSelect', () => {
  it('「vCardの読み込み」を押すと読み込みダイアログを開く', async () => {
    const wrapper = mountRecipientSelect()
    await findButton(wrapper, 'vCardの読み込み')?.trigger('click')
    await flushPromises()
    expect(uploadDialog(wrapper).props('modelValue')).toBe(true)
    expect(document.querySelector('.v-overlay input[type="file"]')).not.toBeNull()
  })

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
    expect(wrapper.text()).toContain('1 / 2 件を印刷')
    expect(wrapper.text()).toContain('佐藤 太郎')
    expect(wrapper.text()).toContain('鈴木 太郎')
  })

  it('宛先を押すとプレビューする宛先にする', async () => {
    const wrapper = mountRecipientSelect(entries, 0)
    // 先頭の行は「すべてチェック」なので、宛先は 2 行目から
    const items = wrapper.findAll('.v-list-item')
    await items[2]?.trigger('click')
    expect(wrapper.emitted('update:currentId')?.[0]).toEqual([1])
  })

  it('チェックで印刷対象を切り替え、プレビューする宛先は変えない', async () => {
    const wrapper = mountRecipientSelect(entries, 0)
    // 先頭のチェックボックスは「すべてチェック」なので、宛先は 2 つ目から
    const checkbox = wrapper.findAll('input[type="checkbox"]')[2]
    await checkbox?.setValue(true)
    expect(wrapper.emitted('update:recipients')?.[0]?.[0]).toMatchObject([
      { id: 0, checked: true },
      { id: 1, checked: true },
    ])
    expect(wrapper.emitted('update:currentId')).toBeUndefined()
  })

  it('一部だけチェックされていれば、すべてチェックする', async () => {
    const wrapper = mountRecipientSelect(entries)
    const toggleAll = wrapper.findAll('.v-list-item')[0]
    expect(toggleAll?.text()).toContain('すべてチェックする')
    await toggleAll?.trigger('click')
    expect(wrapper.emitted('update:recipients')?.[0]?.[0]).toMatchObject([
      { checked: true },
      { checked: true },
    ])
  })

  it('すべてチェックされていれば、すべてのチェックを外す', async () => {
    const wrapper = mountRecipientSelect(entries.map((e) => ({ ...e, checked: true })))
    const toggleAll = wrapper.findAll('.v-list-item')[0]
    expect(toggleAll?.text()).toContain('すべてのチェックを外す')
    await toggleAll?.trigger('click')
    expect(wrapper.emitted('update:recipients')?.[0]?.[0]).toMatchObject([
      { checked: false },
      { checked: false },
    ])
  })

  it('郵便番号・住所・宛名がそろっていない連絡先は渡さず、件数を伝える', async () => {
    const wrapper = mountRecipientSelect()
    await dropFiles(wrapper, [
      new File(
        [[vcard('佐藤'), vcardWithoutZip('鈴木'), vcardWithoutAddress('田中')].join('\n')],
        'a.vcf',
        { type: 'text/vcard' },
      ),
    ])
    const [contacts, rejectedCount] = wrapper.emitted('load')?.[0] ?? []
    expect(contacts).toMatchObject([{ familyName: '佐藤' }])
    expect(rejectedCount).toBe(2)
  })

  it('読み込まなかった宛先は、ボタンを押すとダイアログで名前を見せる', async () => {
    const wrapper = mountRecipientSelect()
    await dropFiles(wrapper, [
      new File([[vcard('佐藤'), vcardWithoutZip('鈴木')].join('\n')], 'a.vcf'),
    ])
    expect(document.body.textContent).not.toContain('郵便番号・住所・宛名のいずれか')
    await openRejectedDialog(wrapper, '読み込まなかった宛先（1 件）')
    expect(rejectedNames()).toEqual(['鈴木 花子'])
  })

  it('すべてそろっていなければ 0 件と弾いた件数を渡し、一覧がなくてもボタンを出す', async () => {
    const wrapper = mountRecipientSelect()
    await dropFiles(wrapper, [new File([vcardWithoutAddress('田中')], 'a.vcf')])
    expect(wrapper.emitted('load')?.[0]).toEqual([[], 1])
    await openRejectedDialog(wrapper, '読み込まなかった宛先（1 件）')
    expect(rejectedNames()).toEqual(['田中 次郎'])
  })

  it('名前のない連絡先は、名前がないことを示して見せる', async () => {
    const wrapper = mountRecipientSelect()
    await dropFiles(wrapper, [
      new File(
        ['BEGIN:VCARD\nVERSION:3.0\nADR:;;千代田1-1-1;千代田区;東京都;100-0001;\nEND:VCARD'],
        'a.vcf',
      ),
    ])
    await openRejectedDialog(wrapper, '読み込まなかった宛先')
    expect(rejectedNames()).toEqual(['（名前のない連絡先）'])
  })

  it('次の読み込みでは、前回弾いた宛先を残さない', async () => {
    const wrapper = mountRecipientSelect()
    await dropFiles(wrapper, [new File([vcardWithoutAddress('田中')], 'a.vcf')])
    expect(findButton(wrapper, '読み込まなかった宛先')).toBeDefined()
    await dropFiles(wrapper, [new File([vcard('佐藤')], 'b.vcf')])
    expect(findButton(wrapper, '読み込まなかった宛先')).toBeUndefined()
  })

  it('読み込みの途中で一覧をクリアしたら、その読み込みの結果は反映しない', async () => {
    const wrapper = mountRecipientSelect(entries)
    const pending = deferredFile([vcard('田中'), vcardWithoutAddress('鈴木')].join('\n'), 'a.vcf')
    await dropFiles(wrapper, [pending.file])
    await findButton(wrapper, '一覧をクリア')?.trigger('click')
    pending.resolve()
    await flushPromises()
    expect(wrapper.emitted('clear')).toHaveLength(1)
    expect(wrapper.emitted('load')).toBeUndefined()
    expect(findButton(wrapper, '読み込まなかった宛先')).toBeUndefined()
  })

  it('読み込みの途中で一覧をクリアしたら、その読み込みのエラーも伝えない', async () => {
    const wrapper = mountRecipientSelect(entries)
    const pending = deferredFile('', 'broken.vcf')
    await dropFiles(wrapper, [pending.file])
    await findButton(wrapper, '一覧をクリア')?.trigger('click')
    pending.reject(new Error('読み込み失敗'))
    await flushPromises()
    expect(wrapper.emitted('loadError')).toBeUndefined()
  })

  it('クリアしたあとに始めた読み込みは反映する', async () => {
    const wrapper = mountRecipientSelect(entries)
    await findButton(wrapper, '一覧をクリア')?.trigger('click')
    await dropFiles(wrapper, [new File([vcard('田中')], 'a.vcf')])
    expect(wrapper.emitted('load')?.[0]?.[0]).toMatchObject([{ familyName: '田中' }])
  })

  it('「すべてチェック」のチェックボックスに、操作の名前を付ける', () => {
    const wrapper = mountRecipientSelect(entries)
    const toggleAll = wrapper.findAll('input[type="checkbox"]')[0]
    expect(toggleAll?.attributes('aria-label')).toBe('すべてチェックする')
  })

  it('一覧をクリアすると、弾いた宛先も消す', async () => {
    const wrapper = mountRecipientSelect(entries)
    await dropFiles(wrapper, [new File([vcardWithoutAddress('田中')], 'a.vcf')])
    expect(findButton(wrapper, '読み込まなかった宛先')).toBeDefined()
    await findButton(wrapper, '一覧をクリア')?.trigger('click')
    expect(findButton(wrapper, '読み込まなかった宛先')).toBeUndefined()
  })

  it('読み込みが終わったら読み込みダイアログを閉じる', async () => {
    const wrapper = mountRecipientSelect()
    await dropFiles(wrapper, [new File([vcard('佐藤')], 'a.vcf')])
    expect(uploadDialog(wrapper).props('modelValue')).toBe(false)
  })

  it('読み込めなかったときも、エラーが見えるようにダイアログを閉じる', async () => {
    const wrapper = mountRecipientSelect()
    await dropFiles(wrapper, [new File(['hello'], 'memo.txt')])
    expect(uploadDialog(wrapper).props('modelValue')).toBe(false)
  })

  it('弾いた連絡先がなければボタンを出さず、0 件を伝える', async () => {
    const wrapper = mountRecipientSelect()
    await dropFiles(wrapper, [new File([vcard('佐藤')], 'a.vcf')])
    expect(findButton(wrapper, '読み込まなかった宛先')).toBeUndefined()
    expect(wrapper.emitted('load')?.[0]?.[1]).toBe(0)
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
