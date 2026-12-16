/** 宛先の型定義。宛先はブラウザに保存せず、画面を開いている間だけ持つ。 */

import type { Contact } from './Contact'
import type { PersonName } from './Name'

/** 一覧に読み込んだ宛先の 1 件 */
export interface RecipientEntry {
  /** 一覧の中で一意な番号。読み込んだ順に振る */
  id: number
  contact: Contact
  /** 印刷対象にするか */
  checked: boolean
  /** 印刷する関連名のインデックス */
  relatedNameIndexes: number[]
}

/** はがきに流し込む宛先のデータ */
export interface RecipientAtena {
  zip: string
  /** 1 行目が都道府県〜番地、2 行目以降が建物名など */
  address: string[]
  names: PersonName[]
  /** 敬称 (様・御中など)。全行に付ける */
  honorific: string
}
