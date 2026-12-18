<script setup lang="ts">
import { computed, ref } from 'vue'

import RecipientItem from '@/component/RecipientItem.vue'
import { displayName } from '@/lib/name'
import { partitionByAtena } from '@/lib/recipient'
import { decodeVCardBytes, parseVCards } from '@/lib/vcard'

import type { Contact } from '@/types/Contact'
import type { RecipientEntry } from '@/types/Recipient'

const recipients = defineModel<RecipientEntry[]>('recipients', { required: true })
/** プレビューに表示している宛先の id */
const currentId = defineModel<number | null>('currentId', { required: true })

const emit = defineEmits<{
  /**
   * 1 件以上の連絡先を読み込んだ。contacts は宛名がそろっているもの (0 件のこともある)、
   * rejectedCount は郵便番号・住所・宛名がそろわず読み込まなかった件数
   */
  load: [contacts: Contact[], rejectedCount: number]
  /** 読み込めなかったファイルの説明 */
  loadError: [text: string]
  clear: []
}>()

/** ファイルの選択欄は読み込み用。読み込みが終わったら空に戻す */
const files = ref<File[]>([])
const isUploadDialogOpen = ref(false)

/**
 * 最後の読み込みで、郵便番号・住所・宛名がそろわず読み込まなかった連絡先の名前。
 * 空でなければボタンを出し、押すとダイアログで一覧を見せる
 */
const rejectedNames = ref<string[]>([])
const isRejectedDialogOpen = ref(false)
const UNNAMED_CONTACT = '（名前のない連絡先）'

/**
 * 「一覧をクリア」を押した回数。読み込みの途中でクリアされたら、その読み込みの結果は捨てる
 * (クリアした一覧に、クリア前に始めた読み込みの宛先が戻らないようにする)
 */
let clearGeneration = 0

const toFileList = (value: File | File[]): File[] => (Array.isArray(value) ? value : [value])

const loadFiles = async (selected: File[]): Promise<void> => {
  const generation = clearGeneration
  const contacts: Contact[] = []
  for (const file of selected) {
    try {
      const bytes = new Uint8Array(await file.arrayBuffer())
      if (generation !== clearGeneration) return
      const found = parseVCards(decodeVCardBytes(bytes))
      if (found.length === 0) emit('loadError', `${file.name} から vCard を読み込めませんでした`)
      contacts.push(...found)
    } catch (error) {
      if (generation !== clearGeneration) return
      emit('loadError', `${file.name} の読み込みに失敗しました: ${String(error)}`)
    }
  }
  const { accepted, rejected } = partitionByAtena(contacts)
  // 前回の読み込み分は残さず、今回の読み込みで弾いたものだけを見せる
  rejectedNames.value = rejected.map((contact) => displayName(contact) || UNNAMED_CONTACT)
  if (contacts.length > 0) emit('load', accepted, rejected.length)
  if (files.value === selected) {
    files.value = []
    // 読み込みの結果 (成功・エラーのメッセージ) はダイアログの背面に出るため、終わったら閉じる
    isUploadDialogOpen.value = false
  }
}

const onFilesUpdate = (value: File | File[]): void => {
  files.value = toFileList(value)
  if (files.value.length > 0) void loadFiles(files.value)
}

const checkedCount = computed(() => recipients.value.filter((r) => r.checked).length)

const listHeader = computed(() =>
  checkedCount.value !== recipients.value.length ? 'すべてチェックする' : 'すべてのチェックを外す',
)

const setChecked = (id: number, checked: boolean): void => {
  recipients.value = recipients.value.map((r) => (r.id === id ? { ...r, checked } : r))
}

const setRelatedName = (id: number, index: number, checked: boolean): void => {
  recipients.value = recipients.value.map((r) => {
    if (r.id !== id) return r
    const others = r.relatedNameIndexes.filter((i) => i !== index)
    return { ...r, relatedNameIndexes: checked ? [...others, index] : others }
  })
}

const setHonorific = (id: number, honorific: string): void => {
  recipients.value = recipients.value.map((r) => (r.id === id ? { ...r, honorific } : r))
}

const setPrintOrg = (id: number, printOrg: boolean): void => {
  recipients.value = recipients.value.map((r) => (r.id === id ? { ...r, printOrg } : r))
}

const toggleAllChecked = (checked: boolean): void => {
  recipients.value = recipients.value.map((r) => ({ ...r, checked }))
}

const clearList = (): void => {
  clearGeneration += 1
  files.value = []
  rejectedNames.value = []
  emit('clear')
}
</script>

<template>
  <section class="recipient-select">
    <v-card title="宛先" class="recipients-card">
      <template #append>
        <v-btn
          v-if="rejectedNames.length"
          class="rejected-button"
          append-icon="mdi-alert"
          color="error"
          size="small"
          variant="text"
          @click="isRejectedDialogOpen = true"
        >
          読み込まなかった宛先（{{ rejectedNames.length }} 件）
        </v-btn>
      </template>
      <v-card-text class="recipients-body">
        <div class="uploader-container">
          <v-dialog v-model="isUploadDialogOpen" max-width="500">
            <template v-slot:activator="{ props: activatePopup }">
              <p class="d-flex align-center justify-center">
                <v-btn
                  v-bind="activatePopup"
                  block
                  prepend-icon="mdi-card-account-details-outline"
                  text="vCardの読み込み"
                />
              </p>
            </template>
            <template #default>
              <v-card>
                <v-card-text>
                  <v-file-upload
                    :model-value="files"
                    accept=".vcf,text/vcard,text/x-vcard"
                    browse-text="vCard(.vcf)ファイルを選択"
                    divider-text="または"
                    icon="mdi-card-account-details"
                    multiple
                    title="vCard(.vcf)をドロップ"
                    @update:model-value="onFilesUpdate"
                  />
                </v-card-text>
                <v-card-actions>
                  <v-btn text="閉じる" @click="isUploadDialogOpen = false" />
                </v-card-actions>
              </v-card>
            </template>
          </v-dialog>
        </div>
        <div v-if="recipients.length" class="list-container">
          <v-list-item
            :title="listHeader"
            @click="toggleAllChecked(checkedCount !== recipients.length)"
          >
            <template #prepend>
              <v-checkbox-btn
                :aria-label="listHeader"
                color="success"
                density="compact"
                :indeterminate="checkedCount > 0 && checkedCount < recipients.length"
                :model-value="checkedCount === recipients.length"
              />
            </template>
          </v-list-item>
          <v-list class="recipient-list" density="compact">
            <recipient-item
              v-for="recipient in recipients"
              :key="recipient.id"
              :recipient="recipient"
              v-model:current-id="currentId"
              @set-checked="setChecked"
              @set-related-name="setRelatedName"
              @set-honorific="setHonorific"
              @set-print-org="setPrintOrg"
            />
          </v-list>
          <div class="mt-4 d-flex align-center justify-space-between">
            <span>チェック: {{ checkedCount }} / {{ recipients.length }} 件</span>
            <v-btn
              color="error"
              prepend-icon="mdi-delete-outline"
              size="small"
              variant="tonal"
              @click="clearList"
            >
              一覧をクリア
            </v-btn>
          </div>
        </div>
      </v-card-text>
    </v-card>
    <v-dialog v-model="isRejectedDialogOpen" max-width="500">
      <v-card title="読み込まなかった宛先">
        <v-card-text>
          <p>
            郵便番号・住所・宛名のいずれかが登録されていない連絡先は読み込みませんでした（{{
              rejectedNames.length
            }}
            件）。
          </p>
          <ul class="rejected-list mt-2 ps-6">
            <li v-for="(name, i) in rejectedNames" :key="i">{{ name }}</li>
          </ul>
        </v-card-text>
        <v-card-actions>
          <v-btn text="OK" @click="isRejectedDialogOpen = false" />
        </v-card-actions>
      </v-card>
    </v-dialog>
  </section>
</template>

<style scoped>
/*
 * 親 (App.vue の右カラム) から高さの上限を受け取り、宛先一覧だけをスクロールさせる。
 * flex: 0 1 auto なので、件数が少ないときは中身の高さのまま伸びない。
 * min-height: 0 がないと flex アイテムは中身より縮まないため、各階層に付ける。
 */
.recipient-select,
.recipients-card,
.recipients-body,
.list-container {
  display: flex;
  flex-direction: column;
  flex: 0 1 auto;
  min-height: 0;
}

/*
 * 見出しの行は、既定ではタイトルの列が縮む。幅が狭いときにタイトル「宛先」が切れないよう、
 * タイトルは中身の幅のまま残し、右端の「読み込まなかった宛先」の列を縮めて文言を省略する
 */
.recipients-card :deep(.v-card-item) {
  grid-template-columns: max-content max-content minmax(0, 1fr);
}

.recipients-card :deep(.v-card-item__append) {
  justify-content: flex-end;
  min-width: 0;
}

.rejected-button {
  max-width: 100%;
}

.rejected-button :deep(.v-btn__content) {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rejected-list {
  max-height: 40vh;
  overflow-y: auto;
}

.recipient-list {
  flex: 0 1 auto;
  min-height: 0;
  overflow-y: auto;
}
</style>
