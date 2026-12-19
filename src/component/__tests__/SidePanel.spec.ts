import { afterEach, describe, expect, it } from 'vite-plus/test'

import { mount } from '@vue/test-utils'
import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'

import { NEW_ISSUE_URL, REPOSITORY_URL } from '@/constants'

import SidePanel from '../SidePanel.vue'

const mountSidePanel = (props: { open?: boolean; showOnStartup?: boolean } = {}) =>
  mount(SidePanel, {
    props: { open: true, showOnStartup: true, ...props },
    attachTo: document.body,
    global: { plugins: [createVuetify({ components, directives })] },
  })

afterEach(() => {
  document.body.innerHTML = ''
})

describe('SidePanel', () => {
  it('不具合の報告と GitHub へのリンクを、新しいタブで開く', () => {
    const wrapper = mountSidePanel()
    const issue = wrapper.find('a.issue-link')
    const repository = wrapper.find('a.repository-link')
    expect(issue.attributes()).toMatchObject({ href: NEW_ISSUE_URL, target: '_blank' })
    expect(repository.attributes()).toMatchObject({ href: REPOSITORY_URL, target: '_blank' })
    expect(issue.attributes('rel')).toContain('noopener')
    expect(repository.attributes('rel')).toContain('noopener')
  })

  it('「このアプリの使い方」を押すと、パネルを閉じてヘルプを開く', async () => {
    const wrapper = mountSidePanel()
    await wrapper.find('.help-item').trigger('click')
    expect(wrapper.emitted('update:open')).toEqual([[false]])
    expect(wrapper.emitted('open-help')).toHaveLength(1)
  })

  it('スイッチで、起動時にパネルを開くかを切り替える', async () => {
    const wrapper = mountSidePanel({ showOnStartup: true })
    const input = wrapper.find('.startup-switch input')
    expect(input.element).toHaveProperty('checked', true)
    await input.setValue(false)
    expect(wrapper.emitted('update:showOnStartup')).toEqual([[false]])
    // パネルの開閉は変えない
    expect(wrapper.emitted('update:open')).toBeUndefined()
  })
})
