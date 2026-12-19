<script setup lang="ts">
import { computed, ref } from 'vue'

import { NEW_ISSUE_URL } from '@/constants'
import { PRINT_OFFSET_LIMIT, printChecklist } from '@/lib/printing'

/** 使い方と注意書きをまとめたヘルプ */
const open = defineModel<boolean>({ required: true })
const { heightMm, widthMm } = defineProps<{
  /** 印刷の確認項目に出す用紙の大きさ (mm)。選んでいる雛形のもの */
  widthMm: number
  heightMm: number
}>()

const checklist = computed(() => printChecklist(widthMm, heightMm))
/** 開いている項目。最初は「はじめに」だけ開く */
const openedPanels = ref<string[]>(['intro'])
</script>

<template>
  <v-dialog v-model="open" max-width="720" scrollable>
    <v-card title="このアプリの使い方">
      <v-card-text>
        <v-expansion-panels v-model="openedPanels" class="mt-1" multiple variant="accordion">
          <v-expansion-panel class="help-intro" title="はじめに" value="intro">
            <v-expansion-panel-text>
              <p>
                「連絡先」アプリから書き出した
                vCard（.vcf）を読み込み、はがきの宛名面を印刷します。<br />
                パソコンのブラウザ向けです（Chrome と Safari で動作を確認しています）。
              </p>
              <ol class="ml-6 my-2">
                <li>ひな形を選ぶ。</li>
                <li>宛先の vCard を読み込み、印刷する宛先にチェックを入れる。</li>
                <li>必要なら差出人の vCard を読み込み、「差出人を印刷する」をオンにする。</li>
                <li>「まとめて印刷」を押し、確認ダイアログの内容を確かめてから印刷する。</li>
              </ol>
              <p>
                初めて使うプリンタでは、先に普通紙やハガキテストプリント用紙などで印刷して、印刷位置を確かめてください。
              </p>
            </v-expansion-panel-text>
          </v-expansion-panel>

          <v-expansion-panel class="help-vcard" title="vCard の書き出し方" value="vcard">
            <v-expansion-panel-text>
              <p>Mac の「連絡先」アプリでは、次のように書き出します。</p>
              <ol class="ml-6 my-2">
                <li>
                  「連絡先」アプリで宛先にする連絡先を選ぶ（Shift キーで範囲を、Command
                  キーで1件ずつ選べます。リストを選ぶとまとめて書き出せます）。
                </li>
                <li>
                  メニューの「ファイル」→「書き出す」→「vCard
                  を書き出す…」を選ぶか、選択した項目の上で右クリックして保存する。
                </li>
                <li>
                  保存したファイルを、【宛先】の「vCardの読み込み」で読み込む（ファイルをドラッグ＆ドロップしても読み込めます）。
                </li>
              </ol>
              <p>
                使い方のヒント:<br />
                vCard
                はドラッグ＆ドロップで任意のフォルダーやデスクトップなどに直接コピーすることもできます。
              </p>
              <p>
                差出人は、自分の連絡先を同じように書き出し、【差出人】の「vCardを選択」で読み込みます。
              </p>
            </v-expansion-panel-text>
          </v-expansion-panel>

          <v-expansion-panel class="help-related" title="連名の登録のしかた" value="related">
            <v-expansion-panel-text>
              <p>
                連絡先の「関連名」に家族などの名前を登録すると、連名として印刷できます。
                宛先は宛先ごとの詳細設定（ⓘ ボタン）で、差出人は「連名で印刷」から選びます。
              </p>
              <ul class="ml-6 my-2">
                <li>姓と名を空白で区切って登録してください（例: 「山田 花子」）。</li>
                <li>
                  注意:
                  区切りがなく、本人と姓が違う名前（「山田花子」）は、姓と名の境目が分からないため、名の欄にまとめて印刷されます。
                </li>
                <li>本人と同じ姓なら、区切りのない名前（「佐藤さくら」）でも姓は省かれます。</li>
              </ul>
            </v-expansion-panel-text>
          </v-expansion-panel>

          <v-expansion-panel class="help-print" title="印刷するとき" value="print">
            <v-expansion-panel-text>
              <p>ブラウザの印刷ダイアログで、次の設定にしてください。</p>
              <ul class="ml-6 my-2 checklist">
                <li v-for="item in checklist" :key="item.label">
                  {{ item.label }}: <strong>{{ item.value }}</strong>
                  <small v-if="item.note" class="d-block text-medium-emphasis">
                    {{ item.note }}
                  </small>
                </li>
              </ul>
              <p class="font-weight-bold mt-4">印刷がずれるとき</p>
              <ol class="ml-6 my-2">
                <li>
                  「印刷位置を調整」（印刷ボタンの左にある、歯車つきのプリンタのアイコン）を開き、「位置合わせ用に枠も印刷する」をオンにする。
                </li>
                <li>普通紙に印刷し、はがきと重ねて、ずれた向きと長さを測る。</li>
                <li>
                  横・縦の値を 0.1mm 単位で直す（最大
                  {{ PRINT_OFFSET_LIMIT }}mm）。設定はこのブラウザに保存されます。
                </li>
              </ol>
            </v-expansion-panel-text>
          </v-expansion-panel>

          <v-expansion-panel class="help-data" title="データの取り扱いについて" value="data">
            <v-expansion-panel-text>
              <p>
                読み込んだデータは、すべてブラウザの中だけで処理します。サーバーには送信しません。
              </p>
              <ul class="ml-6 my-2">
                <li>
                  差出人:
                  次回も使えるように、このブラウザに保存します。「保存した差出人を削除」で削除できます。共用のパソコンで使った場合は、使い終わったら<strong>必ず削除してください</strong>。
                </li>
                <li>
                  宛先:
                  ブラウザには保存しません。ページを閉じたり再読み込みしたりすると消えるので、もう一度読み込んでください（宛先ごとの設定やチェックも消えます）。
                </li>
                <li>印刷位置の調整: このブラウザに保存します。</li>
              </ul>
            </v-expansion-panel-text>
          </v-expansion-panel>

          <v-expansion-panel class="help-issue" title="不具合の報告・要望" value="issue">
            <v-expansion-panel-text>
              <p>
                <a
                  :href="NEW_ISSUE_URL"
                  class="issue-link"
                  rel="noopener noreferrer"
                  target="_blank"
                  >GitHub の Issues</a
                >
                で受け付けています。大変申し訳ございませんが個人で作っているため、返事や対応についてはお約束できません。あらかじめご了承いただければと思います。
              </p>
              <p>
                注意: Issue は誰でも読めるので、実在の住所・氏名や vCard
                ファイルの中身は貼らないでください。
              </p>
            </v-expansion-panel-text>
          </v-expansion-panel>
        </v-expansion-panels>
      </v-card-text>
      <v-card-actions>
        <v-btn text="閉じる" @click="open = false" />
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
