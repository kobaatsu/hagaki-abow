import { describe, expect, it } from 'vite-plus/test'

import { mount } from '@vue/test-utils'
import App from '../App.vue'

describe('App', () => {
  it('mounts renders properly', () => {
    const wrapper = mount(App)
    expect(wrapper.text()).toBeTruthy()
  })

  it('メッセージがなければ、画面上部を覆うメッセージ欄を描画しない', () => {
    const wrapper = mount(App)
    expect(wrapper.find('.messages').exists()).toBe(false)
  })
})
