import { afterEach, describe, expect, it } from 'vite-plus/test'

import { mount } from '@vue/test-utils'
import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'

import PrintOut from '../PrintOut.vue'

import type { PrintOffset } from '@/types/Print'

const mountPrintOut = (
  props: { canPrintCurrent?: boolean; checkedCount?: number; offset?: PrintOffset } = {},
) =>
  mount(PrintOut, {
    props: {
      canPrintCurrent: true,
      checkedCount: 2,
      offset: { x: 0, y: 0 },
      showGuides: false,
      ...props,
    },
    attachTo: document.body,
    global: { plugins: [createVuetify({ components, directives })] },
  })

/** 印刷位置の調整ダイアログを開く */
const openAdjust = async (wrapper: ReturnType<typeof mountPrintOut>) => {
  await wrapper.find('.adjust-button').trigger('click')
  await new Promise((r) => setTimeout(r))
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('PrintOut', () => {
  it('ボタンを押すと、それぞれの印刷を求める', async () => {
    const wrapper = mountPrintOut()
    await wrapper.find('.print-current-button').trigger('click')
    await wrapper.find('.print-checked-button').trigger('click')
    expect(wrapper.emitted('printCurrent')).toHaveLength(1)
    expect(wrapper.emitted('printChecked')).toHaveLength(1)
  })

  it('まとめて印刷のボタンに、チェックした件数を添える', () => {
    const wrapper = mountPrintOut({ checkedCount: 3 })
    const button = wrapper.find('.print-checked-button')
    expect(button.text()).toContain('まとめて印刷')
    expect(button.attributes('aria-label')).toBe('まとめて印刷（チェックした宛先 3 件）')
    const badge = wrapper.findAll('.v-badge__badge').find((b) => b.text() === '3')
    expect(badge?.isVisible()).toBe(true)
    wrapper.unmount()
  })

  it('チェックが 0 件なら件数を出さない', () => {
    const wrapper = mountPrintOut({ checkedCount: 0 })
    expect(wrapper.findAll('.v-badge__badge').some((b) => b.text() === '0' && b.isVisible())).toBe(
      false,
    )
    wrapper.unmount()
  })

  it('印刷できるものがなければボタンを押せない', () => {
    const wrapper = mountPrintOut({ canPrintCurrent: false, checkedCount: 0 })
    expect(wrapper.find('.print-current-button').attributes('disabled')).toBeDefined()
    expect(wrapper.find('.print-checked-button').attributes('disabled')).toBeDefined()
  })

  it('調整していなければ、調整ボタンに印を付けない', () => {
    const wrapper = mountPrintOut()
    expect(wrapper.find('.v-badge__badge').isVisible()).toBe(false)
    wrapper.unmount()
  })

  it('調整中なら調整ボタンに印を付け、「元に戻す」で調整なしに戻す', async () => {
    const wrapper = mountPrintOut({ offset: { x: 1.5, y: -0.5 } })
    expect(wrapper.find('.v-badge__badge').isVisible()).toBe(true)
    await openAdjust(wrapper)
    expect(document.querySelector<HTMLInputElement>('.offset-x-mm input')?.value).toBe('1.5')
    expect(document.querySelector<HTMLInputElement>('.offset-y-mm input')?.value).toBe('-0.5')
    Array.from(document.querySelectorAll('button'))
      .find((b) => b.textContent?.includes('元に戻す'))
      ?.click()
    expect(wrapper.emitted('update:offset')).toEqual([[{ x: 0, y: 0 }]])
    wrapper.unmount()
  })

  it('値の入力欄を変えると、その軸だけ変える', async () => {
    const wrapper = mountPrintOut({ offset: { x: 1, y: 2 } })
    await openAdjust(wrapper)
    const input = (cls: string) =>
      wrapper.findAllComponents({ name: 'VNumberInput' }).find((c) => c.classes(cls))
    input('offset-x-mm')?.vm.$emit('update:modelValue', 0.5)
    // 空欄にしたら 0 にする
    input('offset-y-mm')?.vm.$emit('update:modelValue', null)
    expect(wrapper.emitted('update:offset')).toEqual([[{ x: 0.5, y: 2 }], [{ x: 0.5, y: 0 }]])
    wrapper.unmount()
  })

  it('値の入力欄はキーボードで操作でき、↑キーで 0.1mm 増える', async () => {
    const wrapper = mountPrintOut({ offset: { x: 1, y: 2 } })
    await openAdjust(wrapper)
    const input = document.querySelector<HTMLInputElement>('.offset-x-mm input')
    expect(input).not.toBeNull()
    expect(input?.closest('[aria-hidden="true"]')).toBeNull()
    input?.focus()
    input?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }))
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:offset')?.[0]).toEqual([{ x: 1.1, y: 2 }])
    wrapper.unmount()
  })

  it('「閉じる」でダイアログを閉じる', async () => {
    const wrapper = mountPrintOut()
    await openAdjust(wrapper)
    expect(document.body.textContent).toContain('印刷位置の調整')
    Array.from(document.querySelectorAll('button'))
      .find((b) => b.textContent?.includes('閉じる'))
      ?.click()
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'VDialog' }).props('modelValue')).toBe(false)
    wrapper.unmount()
  })
})
