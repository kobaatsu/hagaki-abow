import { describe, expect, it } from 'vite-plus/test'

import { mount } from '@vue/test-utils'
import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'

import { templates } from '@/templates'

import HagakiSheet from '../HagakiSheet.vue'

import type { PrintOffset, SenderPrintData } from '@/types/Print'
import type { RecipientAtena } from '@/types/Recipient'

const template = templates[0]
if (!template) throw new Error('テンプレートがありません')

const sender: SenderPrintData = {
  printSender: true,
  address: ['架空県例示市見本町1-2-3'],
  email: '',
  names: [{ familyName: '佐藤', givenName: '一郎' }],
  organization: '',
  zip: '9876543',
  printQr: false,
}

const recipient: RecipientAtena = {
  address: ['東京都千代田区千代田1-1-1'],
  honorifics: ['様'],
  names: [{ familyName: '山田', givenName: '花子' }],
  organization: null,
  zip: '1000001',
}

const mountSheet = (
  props: { showGuides?: boolean; offset?: PrintOffset; recipient?: RecipientAtena | null } = {},
) =>
  mount(HagakiSheet, {
    props: { recipient, sender, template, ...props },
    global: { plugins: [createVuetify({ components, directives })] },
  })

describe('HagakiSheet', () => {
  it('用紙の大きさで、宛先と差出人を描く', () => {
    const wrapper = mountSheet()
    const style = wrapper.attributes('style')
    expect(style).toContain(`width: ${template.layout.width}mm`)
    expect(style).toContain(`height: ${template.layout.height}mm`)
    expect(wrapper.text()).toContain('山田')
    expect(wrapper.text()).toContain('佐藤')
  })

  it('既定では用紙に印刷済みの要素 (切手・「郵便はがき」) も描く', () => {
    const wrapper = mountSheet()
    expect(wrapper.find('.guide-stamp').exists()).toBe(true)
    expect(wrapper.text()).toContain('郵便はがき')
    expect(wrapper.classes()).not.toContain('is-guides-hidden')
  })

  it('「郵便はがき」の文字は、雛形の header の枠に置く', () => {
    const { left, top, width, height } = template.layout.header.frame
    const style = (mountSheet().find('.header').element as HTMLElement).style
    expect([style.left, style.top, style.width, style.height]).toEqual(
      [left, top, width, height].map((v) => `${v}mm`),
    )
  })

  it('showGuides が false なら、印刷済みの要素を描かず、郵便番号の枠を消す', () => {
    const wrapper = mountSheet({ showGuides: false })
    expect(wrapper.find('.guide-stamp').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('郵便はがき')
    expect(wrapper.classes()).toContain('is-guides-hidden')
    // 郵便番号の数字は消さない
    expect(wrapper.text()).toContain('1')
  })

  it('位置の調整があれば、中身をまとめて動かす', () => {
    const wrapper = mountSheet({ offset: { x: 1.5, y: -0.5 } })
    expect(wrapper.find('.sheet-content').attributes('style')).toContain(
      'transform: translate(1.5mm, -0.5mm)',
    )
  })

  it('調整がなければ動かさない', () => {
    const wrapper = mountSheet({ offset: { x: 0, y: 0 } })
    expect(wrapper.find('.sheet-content').attributes('style') ?? '').not.toContain('transform')
  })
})
