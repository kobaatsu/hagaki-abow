<script setup lang="ts">
import { formatAddress } from '@/lib/address'
import { decodeVCardBytes, parseVCards } from '@/lib/vcard'

import type { Message } from '@/App.vue'
import type { Contact } from '@/types/Contact'

const messages = defineModel<Message[]>('messages', { required: true })
const printSender = defineModel<boolean>('printSender', { required: true })
const sender = defineModel<Contact | null>('sender', { required: true })
const senderAddressIndex = defineModel<number>('senderAddressIndex', { required: true })
const senderRelatedIndexes = defineModel<number[]>('senderRelatedIndexes', { required: true })
const senderEmailIndex = defineModel<number>('senderEmailIndex', { required: true })
const showQr = defineModel<boolean>('showQr', { required: true })

const pushMessage = (msg: Message): void => {
  messages.value = [...messages.value, msg]
}

const handleSenderFile = async (e: Event): Promise<void> => {
  const file = (e.target as HTMLInputElement)?.files?.[0]
  if (file === undefined) {
    sender.value = null
    return
  }
  try {
    const [contact] = parseVCards(decodeVCardBytes(new Uint8Array(await file.arrayBuffer())))
    if (!contact) {
      pushMessage({ type: 'error', text: '差出人の vCard を読み込めませんでした' })
      return
    }
    sender.value = contact
  } catch (error) {
    pushMessage({ type: 'error', text: `読み込みに失敗しました: ${String(error)}` })
  }
}
</script>

<template>
  <section>
    <v-card title="差出人">
      <v-card-text>
        <v-switch v-model="printSender" color="primary" label="差出人を印刷する" />
        <v-file-input
          accept=".vcf,text/vcard,text/x-vcard"
          density="compact"
          label="vCardを選択"
          prepend-icon="mdi-card-account-details-outline"
          :disabled="!printSender"
          @change="handleSenderFile($event)"
          @click:clear="sender = null"
        />
        <v-radio-group
          v-if="sender?.addresses?.length"
          v-model="senderAddressIndex"
          :disabled="!printSender"
        >
          <v-radio
            v-for="(_a, i) in sender?.addresses"
            :key="i"
            :label="formatAddress(sender, i, true)"
            :value="i"
          />
        </v-radio-group>
        <v-expansion-panels variant="accordion">
          <v-expansion-panel title="メールアドレス">
            <v-expansion-panel-text>
              <v-switch
                v-model="showQr"
                :disabled="!sender?.emails?.length"
                color="primary"
                label="メールのQRコードを印刷する"
              />
              <v-radio-group
                v-if="sender?.emails?.length"
                v-model="senderEmailIndex"
                :disabled="!printSender"
              >
                <v-radio
                  v-for="(_a, i) in sender?.emails"
                  :key="i"
                  :label="sender?.emails?.[i]?.value ?? ''"
                  :value="i"
                />
              </v-radio-group>
            </v-expansion-panel-text>
          </v-expansion-panel>
          <v-expansion-panel title="連名で印刷">
            <v-expansion-panel-text>
              <v-checkbox
                v-for="(member, i) in sender?.relatedNames"
                :key="i"
                :label="member.value"
                :value="i"
                v-model="senderRelatedIndexes"
                density="compact"
              />
            </v-expansion-panel-text>
          </v-expansion-panel>
        </v-expansion-panels>
      </v-card-text>
    </v-card>
  </section>
</template>
