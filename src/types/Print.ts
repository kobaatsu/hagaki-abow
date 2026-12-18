/** 印刷まわりの型定義。 */

import type { PersonName } from './Name'
import type { RecipientAtena } from './Recipient'

/**
 * 印刷位置の調整 (mm)。プリンタごとのずれを打ち消すために、はがきの中身をまとめて動かす。
 * x は右、y は下が正
 */
export interface PrintOffset {
  x: number
  y: number
}

/** 印刷前の確認ダイアログで、ブラウザ・プリンタの印刷設定として確認してもらう項目 */
export interface ChecklistItem {
  label: string
  /** 太字で示す設定値 */
  value: string
  note?: string
}

/** はがきに流し込む差出人のデータ。宛先によらず、全部のはがきで同じ */
export interface SenderPrintData {
  /** 差出人を印刷するか。false なら差出人の欄は空ける */
  printSender: boolean
  address: string[]
  email: string
  names: PersonName[]
  /** 印刷する所属。印刷しないときは空文字 */
  organization: string
  zip: string
  /** メールアドレスの QR コードを印刷するか */
  printQr: boolean
}

/** 1 回の印刷で出すはがき */
export interface PrintJob {
  /** 確認ダイアログに出す、何を印刷するかの説明 (「表示中の1枚」など) */
  label: string
  /** 1 枚ごとの宛先。null は宛先なし (差出人だけ) のはがき */
  sheets: (RecipientAtena | null)[]
}
