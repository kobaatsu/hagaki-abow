import { beforeEach, describe, expect, it } from 'vite-plus/test'

import { mount } from '@vue/test-utils'

import PrintConfirmDialog from '@/component/PrintConfirmDialog.vue'
import { STORAGE_KEY_INITIAL_PANEL } from '@/constants'

import App from '../App.vue'

/**
 * .vue の型は vp check では props まで解決されないため、名前で探して props を読む
 * (PrintOut.spec の VDialog と同じ書き方)
 */
const findSidePanel = (wrapper: ReturnType<typeof mount>) =>
  wrapper.findComponent({ name: 'SidePanel' })

beforeEach(() => {
  localStorage.clear()
})

describe('App', () => {
  it('mounts renders properly', () => {
    const wrapper = mount(App)
    expect(wrapper.text()).toBeTruthy()
  })

  it('メッセージがなければ、画面上部を覆うメッセージ欄を描画しない', () => {
    const wrapper = mount(App)
    expect(wrapper.find('.messages').exists()).toBe(false)
  })

  it('印刷の確認ダイアログを置く', () => {
    const wrapper = mount(App)
    expect(wrapper.findComponent(PrintConfirmDialog).exists()).toBe(true)
  })

  it('サイドパネルからヘルプを開く', async () => {
    const wrapper = mount(App)
    const help = wrapper.findComponent({ name: 'HelpDialog' })
    expect(help.props('modelValue')).toBe(false)
    findSidePanel(wrapper).vm.$emit('open-help')
    await wrapper.vm.$nextTick()
    expect(help.props('modelValue')).toBe(true)
  })

  describe('サイドパネル', () => {
    it('初めて開いたときは、サイドパネルを開いておく', () => {
      const wrapper = mount(App)
      expect(findSidePanel(wrapper).props('open')).toBe(true)
    })

    it('起動時に表示しない設定なら、サイドパネルを閉じておく', () => {
      localStorage.setItem(STORAGE_KEY_INITIAL_PANEL, 'false')
      const wrapper = mount(App)
      expect(findSidePanel(wrapper).props('open')).toBe(false)
    })

    it('メニューのボタンで開閉する', async () => {
      localStorage.setItem(STORAGE_KEY_INITIAL_PANEL, 'false')
      const wrapper = mount(App)
      const panel = findSidePanel(wrapper)
      await wrapper.find('.menu-button').trigger('click')
      expect(panel.props('open')).toBe(true)
      await wrapper.find('.menu-button').trigger('click')
      expect(panel.props('open')).toBe(false)
    })

    it('パネルを閉じても、起動時に表示する設定は変えない', async () => {
      const wrapper = mount(App)
      findSidePanel(wrapper).vm.$emit('update:open', false)
      await wrapper.vm.$nextTick()
      expect(findSidePanel(wrapper).props('open')).toBe(false)
      expect(localStorage.getItem(STORAGE_KEY_INITIAL_PANEL)).toBe('true')
    })

    it('起動時に表示しない設定にすると、このブラウザに保存する', async () => {
      const wrapper = mount(App)
      findSidePanel(wrapper).vm.$emit('update:showOnStartup', false)
      await wrapper.vm.$nextTick()
      expect(localStorage.getItem(STORAGE_KEY_INITIAL_PANEL)).toBe('false')
    })
  })
})
