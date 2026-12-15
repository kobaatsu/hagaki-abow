<script setup lang="ts">
import { computed, ref } from 'vue'

import { displayName } from '@/lib/name'
import { decodeVCardBytes, parseVCards } from '@/lib/vcard'

import type { Contact } from '@/types/Contact'
import type { RecipientEntry } from '@/types/Recipient'

const recipients = defineModel<RecipientEntry[]>('recipients', { required: true })
/** プレビューに表示している宛先の id */
const currentId = defineModel<number | null>('currentId', { required: true })

const emit = defineEmits<{
  /** 読み込んだ連絡先 (1 件以上) */
  load: [contacts: Contact[]]
  /** 読み込めなかったファイルの説明 */
  loadError: [text: string]
  clear: []
}>()

/** ファイルの選択欄は読み込み用。読み込みが終わったら空に戻す */
const files = ref<File[]>([])

const toFileList = (value: File | File[]): File[] => (Array.isArray(value) ? value : [value])

const loadFiles = async (selected: File[]): Promise<void> => {
  const contacts: Contact[] = []
  for (const file of selected) {
    try {
      const found = parseVCards(decodeVCardBytes(new Uint8Array(await file.arrayBuffer())))
      if (found.length === 0) emit('loadError', `${file.name} から vCard を読み込めませんでした`)
      contacts.push(...found)
    } catch (error) {
      emit('loadError', `${file.name} の読み込みに失敗しました: ${String(error)}`)
    }
  }
  if (contacts.length > 0) emit('load', contacts)
  if (files.value === selected) files.value = []
}

const onFilesUpdate = async (value: File | File[]): Promise<void> => {
  files.value = toFileList(value)
  if (files.value.length > 0) void loadFiles(files.value)
}

const checkedCount = computed(() => recipients.value.filter((r) => r.checked).length)

const setChecked = (id: number, value: unknown): void => {
  recipients.value = recipients.value.map((r) =>
    r.id === id ? { ...r, checked: value === true } : r,
  )
}

const toggleAllChecked = (checked: boolean): void => {
  recipients.value = recipients.value.map((r) => ({ ...r, checked }))
}
</script>

<template>
  <section class="recipient-select">
    <v-card title="宛先" class="recipients-card">
      <v-card-text class="recipients-body">
        <div class="uploader-container">
          <v-dialog max-width="500">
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
            <template v-slot:default="{ isActive }">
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
                  <v-btn text="閉じる" @click="isActive.value = false" />
                </v-card-actions>
              </v-card>
            </template>
          </v-dialog>
        </div>
        <div v-if="recipients.length" class="list-container">
          <v-list class="recipient-list" density="compact">
            <v-list-item
              :title="
                checkedCount !== recipients.length ? 'すべてチェックする' : 'すべてのチェックを外す'
              "
              @click="toggleAllChecked(checkedCount !== recipients.length)"
            >
              <template #prepend>
                <v-checkbox-btn
                  color="success"
                  density="compact"
                  :indeterminate="checkedCount > 0 && checkedCount < recipients.length"
                  :model-value="checkedCount === recipients.length"
                />
              </template>
            </v-list-item>
            <v-list-item
              v-for="recipient in recipients"
              :key="recipient.id"
              :active="recipient.id === currentId"
              :title="displayName(recipient.contact)"
              color="primary"
              @click="currentId = recipient.id"
            >
              <template #prepend>
                <v-checkbox-btn
                  :aria-label="`${displayName(recipient.contact)} を印刷対象にする`"
                  :model-value="recipient.checked"
                  density="compact"
                  @click.stop
                  @update:model-value="setChecked(recipient.id, $event)"
                />
              </template>
            </v-list-item>
          </v-list>
          <div class="mt-4 d-flex justify-space-between">
            {{ checkedCount }} / {{ recipients.length }} 件を印刷
            <v-btn
              color="error"
              prepend-icon="mdi-delete-outline"
              size="small"
              variant="tonal"
              @click="emit('clear')"
            >
              一覧をクリア
            </v-btn>
          </div>
        </div>
      </v-card-text>
    </v-card>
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

.recipient-list {
  flex: 0 1 auto;
  min-height: 0;
  overflow-y: auto;
}
</style>
