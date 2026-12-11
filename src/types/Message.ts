/** 画面上部に表示する通知メッセージの型定義。 */

import type { VAlert } from 'vuetify/components'

export interface Message {
  type: VAlert['type']
  text: string
}
