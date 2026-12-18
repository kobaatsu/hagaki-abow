import { afterEach, describe, expect, it } from 'vite-plus/test'

import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'

import PrintConfirmDialog from '../PrintConfirmDialog.vue'

import type { PrintJob } from '@/types/Print'

const JOB: PrintJob = { label: 'チェックした宛先', sheets: [null, null, null] }

/** ダイアログの開閉をテストから操作できる親 */
const mountDialog = (showGuides = false) => {
  const isOpen = ref(false)
  const confirmed = ref(0)
  const Host = defineComponent(
    () => () =>
      h(PrintConfirmDialog, {
        modelValue: isOpen.value,
        'onUpdate:modelValue': (value: boolean) => {
          isOpen.value = value
        },
        job: JOB,
        widthMm: 100,
        heightMm: 148,
        offset: { x: 1.5, y: 0 },
        showGuides,
        onConfirm: () => {
          confirmed.value += 1
        },
      }),
  )
  const wrapper = mount(Host, {
    attachTo: document.body,
    global: { plugins: [createVuetify({ components, directives })] },
  })
  const setOpen = async (value: boolean) => {
    isOpen.value = value
    await nextTick()
    await new Promise((r) => setTimeout(r))
  }
  return { wrapper, confirmed, isOpen, setOpen }
}

const printButton = () =>
  Array.from(document.querySelectorAll('button')).find((b) =>
    b.textContent?.includes('印刷ダイアログを開く'),
  )

afterEach(() => {
  document.body.innerHTML = ''
})

describe('PrintConfirmDialog', () => {
  it('枚数と印刷位置の調整を示す', async () => {
    const { wrapper, setOpen } = mountDialog()
    await setOpen(true)
    expect(document.body.textContent).toContain('チェックした宛先（3 枚）を印刷します')
    expect(document.body.textContent).toContain('右へ 1.5mm')
    expect(document.body.textContent).toContain('フチなし')
    wrapper.unmount()
  })

  it('キャンセルで閉じる', async () => {
    const { wrapper, confirmed, isOpen, setOpen } = mountDialog()
    await setOpen(true)
    Array.from(document.querySelectorAll('button'))
      .find((b) => b.textContent?.includes('キャンセル'))
      ?.click()
    await nextTick()
    expect(isOpen.value).toBe(false)
    expect(confirmed.value).toBe(0)
    wrapper.unmount()
  })

  it('確認項目をすべてチェックするまで印刷できない', async () => {
    const { wrapper, confirmed, setOpen } = mountDialog()
    await setOpen(true)
    expect(printButton()?.disabled).toBe(true)

    const boxes = Array.from(document.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'))
    expect(boxes.length).toBe(5)
    for (const box of boxes) box.click()
    await nextTick()
    expect(printButton()?.disabled).toBe(false)

    printButton()?.click()
    expect(confirmed.value).toBe(1)
    wrapper.unmount()
  })

  it('開き直したら確認し直してもらう', async () => {
    const { wrapper, setOpen } = mountDialog()
    await setOpen(true)
    for (const box of document.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')) {
      box.click()
    }
    await setOpen(false)
    await setOpen(true)
    expect(printButton()?.disabled).toBe(true)
    wrapper.unmount()
  })

  it('位置合わせ用に枠も印刷するときは、普通紙に印刷するよう伝える', async () => {
    const { wrapper, setOpen } = mountDialog(true)
    await setOpen(true)
    expect(document.body.textContent).toContain('普通紙')
    wrapper.unmount()
  })
})
