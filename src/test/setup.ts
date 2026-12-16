/**
 * テスト環境 (jsdom) にないブラウザの API を補う。
 * Vuetify のオーバーレイ (v-dialog など) は位置合わせに visualViewport を使う。
 */
if (typeof window.visualViewport === 'undefined' || window.visualViewport === null) {
  const viewport = Object.assign(new EventTarget(), {
    width: window.innerWidth,
    height: window.innerHeight,
    offsetLeft: 0,
    offsetTop: 0,
    pageLeft: 0,
    pageTop: 0,
    scale: 1,
    onresize: null,
    onscroll: null,
    onscrollend: null,
  })
  Object.defineProperty(window, 'visualViewport', { value: viewport, configurable: true })
}
