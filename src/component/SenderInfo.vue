<script setup lang="ts">
import { ref, watch } from 'vue'

import { formatAddressFlat } from '@/lib/address'
import { decodeVCardBytes, parseVCards } from '@/lib/vcard'

import type { Contact } from '@/types/Contact'
import type { Message } from '@/types/Message'

const messages = defineModel<Message[]>('messages', { required: true })
const printSender = defineModel<boolean>('printSender', { required: true })
const sender = defineModel<Contact | null>('sender', { required: true })
const senderAddressIndex = defineModel<number>('senderAddressIndex', { required: true })
const senderRelatedIndexes = defineModel<number[]>('senderRelatedIndexes', { required: true })
const senderEmailIndex = defineModel<number>('senderEmailIndex', { required: true })
const showQr = defineModel<boolean>('showQr', { required: true })

const senderFile = ref<File | File[] | null>(null)

const pushMessage = (msg: Message): void => {
  messages.value = [...messages.value, msg]
}

/** v-file-input の値から 1 つ目のファイルを取り出す */
const firstFile = (value: File | File[] | null): File | null =>
  (Array.isArray(value) ? value[0] : value) ?? null

const loadSenderFile = async (file: File | null): Promise<void> => {
  if (file === null) {
    sender.value = null
    return
  }
  try {
    const [contact] = parseVCards(decodeVCardBytes(new Uint8Array(await file.arrayBuffer())))
    // 読み込み中に別のファイルが選ばれていたら、古い結果は捨てる
    if (firstFile(senderFile.value) !== file) return
    if (contact === undefined) {
      sender.value = null
      pushMessage({ type: 'error', text: '差出人の vCard を読み込めませんでした' })
      return
    }
    sender.value = contact
  } catch (error) {
    if (firstFile(senderFile.value) !== file) return
    sender.value = null
    pushMessage({ type: 'error', text: `読み込みに失敗しました: ${String(error)}` })
  }
}

watch(senderFile, (value) => {
  void loadSenderFile(firstFile(value))
})
</script>

<template>
  <section>
    <v-card title="差出人">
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
