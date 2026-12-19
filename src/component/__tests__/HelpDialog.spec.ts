import { afterEach, describe, expect, it } from 'vite-plus/test'

import { mount } from '@vue/test-utils'
import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'

import { NEW_ISSUE_URL } from '@/constants'
import { printChecklist } from '@/lib/printing'

import HelpDialog from '../HelpDialog.vue'

const mountHelpDialog = async () => {
  const wrapper = mount(HelpDialog, {
    props: { modelValue: true, widthMm: 100, heightMm: 148 },
    attachTo: document.body,
    global: { plugins: [createVuetify({ components, directives })] },
  })
  await new Promise((r) => setTimeout(r))
  return wrapper
}

/** ダイアログは body 直下に描かれるため、document から探す */
const query = (selector: string) => document.body.querySelector(selector)

/** 項目の見出しを押して開く */
const openPanel = async (name: string) => {
  const title = query(`.help-${name} .v-expansion-panel-title`)
  if (!(title instanceof HTMLElement)) throw new Error(`help-${name} not found`)
  title.click()
  await new Promise((r) => setTimeout(r))
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('HelpDialog', () => {
  it('6 つの項目を並べ、最初は「はじめに」だけ開く', async () => {
    await mountHelpDialog()
    const titles = [...document.body.querySelectorAll('.v-expansion-panel-title')].map((el) =>
      el.textContent?.trim(),
    )
    expect(titles).toEqual([
      'はじめに',
      'vCard の書き出し方',
      '連名の登録のしかた',
      '印刷するとき',
      'データの取り扱いについて',
      '不具合の報告・要望',
    ])
    expect(query('.help-intro .v-expansion-panel-text')?.textContent).toContain('ひな形を選ぶ')
    expect(query('.help-print .v-expansion-panel-text__wrapper')).toBeNull()
  })

  it('印刷するときの設定は、印刷前の確認と同じ項目を出す', async () => {
    await mountHelpDialog()
    await openPanel('print')
    const text = query('.help-print .checklist')?.textContent ?? ''
    for (const item of printChecklist(100, 148)) {
      expect(text).toContain(item.label)
      expect(text).toContain(item.value)
    }
  })

  it('不具合の報告は、Issue の作成画面を新しいタブで開く', async () => {
    await mountHelpDialog()
    await openPanel('issue')
    const link = query('.help-issue a.issue-link')
    expect(link?.getAttribute('href')).toBe(NEW_ISSUE_URL)
    expect(link?.getAttribute('target')).toBe('_blank')
    expect(link?.getAttribute('rel')).toContain('noopener')
  })

  it('閉じるボタンで閉じる', async () => {
    const wrapper = await mountHelpDialog()
    const close = [...document.body.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === '閉じる',
    )
    close?.click()
    expect(wrapper.emitted('update:modelValue')).toEqual([[false]])
  })
})
