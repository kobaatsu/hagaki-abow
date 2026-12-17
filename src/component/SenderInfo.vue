<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { parseSender } from '@/composables/useSenderStorage'
import { formatAddressFlat } from '@/lib/address'
import { displayName, isCompanyContact } from '@/lib/name'
import { decodeVCardBytes } from '@/lib/vcard'

import type { Contact } from '@/types/Contact'
import type { Message } from '@/types/Message'

/** 読み込んだ差出人。senderVCard から作られるため、このコンポーネントでは読むだけ */
const { sender } = defineProps<{ sender: Contact | null }>()

const messages = defineModel<Message[]>('messages', { required: true })
const printSender = defineModel<boolean>('printSender', { required: true })
const printSenderOrg = defineModel<boolean>('printSenderOrg', { required: true })
/** 差出人の vCard の元のテキスト。localStorage に保存される。null で削除 */
const senderVCard = defineModel<string | null>('senderVCard', { required: true })
const senderAddressIndex = defineModel<number>('senderAddressIndex', { required: true })
const senderRelatedIndexes = defineModel<number[]>('senderRelatedIndexes', { required: true })
const senderEmailIndex = defineModel<number>('senderEmailIndex', { required: true })
const showQr = defineModel<boolean>('showQr', { required: true })

/** ファイル入力は読み込み用。読み込みが終わったら空に戻し、保存済みの差出人はタイトルに表示する */
const senderFile = ref<File | File[] | null>(null)

const title = computed(() => {
  const name = displayName(sender)
  return name === '' ? '差出人' : `差出人: ${name}`
})

const pushMessage = (msg: Message): void => {
  messages.value = [...messages.value, msg]
}

/** v-file-input の値から 1 つ目のファイルを取り出す */
const firstFile = (value: File | File[] | null): File | null =>
  (Array.isArray(value) ? value[0] : value) ?? null

/** 読み込みに失敗しても、保存済みの差出人は消さない */
const loadSenderFile = async (file: File | null): Promise<void> => {
  if (file === null) return
  try {
    const text = decodeVCardBytes(new Uint8Array(await file.arrayBuffer()))
    // 読み込み中に別のファイルが選ばれていたら、古い結果は捨てる
    if (firstFile(senderFile.value) !== file) return
    if (parseSender(text) === null) {
      pushMessage({ type: 'error', text: '差出人の vCard を読み込めませんでした' })
      return
    }
    senderVCard.value = text
  } catch (error) {
    if (firstFile(senderFile.value) !== file) return
    pushMessage({ type: 'error', text: `読み込みに失敗しました: ${String(error)}` })
  } finally {
    if (firstFile(senderFile.value) === file) senderFile.value = null
  }
}

const emit = defineEmits<{ removeSender: [] }>()

/** 削除前に始まった読み込みが、削除のあとで差出人を保存し直さないよう、ファイル選択も空にする */
const deleteSender = (): void => {
  senderFile.value = null
  emit('removeSender')
}

watch(senderFile, (value) => {
  void loadSenderFile(firstFile(value))
})
</script>

<template>
  <section>
    <v-card :title="title" class="sender-card">
      <template #append>
        <!--
          共用パソコンでも消せるよう、「差出人を印刷する」がオフでも押せるようにする。
          保存値が vCard として読めない (sender が null) 場合も消せるよう、保存テキストの有無で表示する
        -->
        <v-btn
          v-if="senderVCard !== null"
          class="sender-delete-button"
          color="error"
          prepend-icon="mdi-delete-outline"
          size="small"
          variant="tonal"
          @click="deleteSender"
        >
          保存した差出人を削除
        </v-btn>
      </template>
      <v-card-text>
        <v-switch v-model="printSender" color="primary" label="差出人を印刷する" />
        <v-file-input
          v-model="senderFile"
          accept=".vcf,text/vcard,text/x-vcard"
          density="compact"
          label="vCardを選択"
          prepend-icon="mdi-card-account-details-outline"
          :disabled="!printSender"
        />
        <v-radio-group
          v-if="sender?.addresses.length"
          v-model="senderAddressIndex"
          :disabled="!printSender"
        >
          <v-radio
            v-for="(_a, i) in sender.addresses"
            :key="i"
            :label="formatAddressFlat(sender, i)"
            :value="i"
          />
        </v-radio-group>
        <div v-if="sender?.organization && !isCompanyContact(sender)">
          <v-switch
            :disabled="!printSender"
            :label="`所属 &quot;${sender.organization}&quot; を印刷する`"
            v-model="printSenderOrg"
            color="primary"
            size="small"
          />
        </div>
        <v-expansion-panels variant="accordion">
          <v-expansion-panel title="メールアドレス">
            <v-expansion-panel-text>
              <v-switch
                v-model="showQr"
                :disabled="!printSender || !sender?.emails.length"
                color="primary"
                label="メールのQRコードを印刷する"
              />
              <v-radio-group
                v-if="sender?.emails.length"
                v-model="senderEmailIndex"
                :disabled="!printSender"
              >
                <v-radio
                  v-for="(email, i) in sender.emails"
                  :key="i"
                  :label="email.value"
                  :value="i"
                />
              </v-radio-group>
              <p v-else class="text-medium-emphasis">メールアドレスが登録されていません</p>
            </v-expansion-panel-text>
          </v-expansion-panel>
          <v-expansion-panel title="連名で印刷">
            <v-expansion-panel-text>
              <template v-if="sender?.relatedNames.length">
                <v-checkbox
                  v-for="(member, i) in sender.relatedNames"
                  :key="i"
                  v-model="senderRelatedIndexes"
                  density="compact"
                  :disabled="!printSender"
                  :label="member.value"
                  :value="i"
                />
              </template>
              <p v-else class="text-medium-emphasis">連名が登録されていません</p>
            </v-expansion-panel-text>
          </v-expansion-panel>
        </v-expansion-panels>
      </v-card-text>
    </v-card>
  </section>
</template>

<style scoped>
.sender-card :deep(.v-card-item) {
  grid-template-columns: max-content minmax(0, 1fr) minmax(0, 1fr);
}

.sender-card :deep(.v-card-item__append) {
  justify-content: flex-end;
  min-width: 0;
}

.sender-delete-button {
  max-width: 100%;
}

.sender-delete-button :deep(.v-btn__content) {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
