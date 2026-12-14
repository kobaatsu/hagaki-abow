<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import LayoutPreview from '@/component/LayoutPreview.vue'
import PrintOut from '@/component/PrintOut.vue'
import RecipientSelect from '@/component/RecipientSelect.vue'
import SenderInfo from '@/component/SenderInfo.vue'
import TemplateSelect from '@/component/TemplateSelect.vue'
import { useSenderStorage } from '@/composables/useSenderStorage'
import { formatAddressLines, pickZip, preferredAddressIndex } from '@/lib/address'
import { generateSenderName } from '@/lib/name'
import { templates } from '@/templates/index.ts'

import type { TemplateEntry } from '@/templates/index.ts'
import type { Message } from '@/types/Message'

const messages = ref<Message[]>([])
const pushMessage = (msg: Message): void => {
  messages.value = [...messages.value, msg]
}
const dismissMessage = (index: number): void => {
  messages.value = messages.value.filter((_m, i) => i !== index)
}

const defaultTemplate = templates[0]
const selectedTemplate = ref<TemplateEntry | undefined>(defaultTemplate)

const printSender = ref(false)
const {
  senderVCard,
  sender,
  remove: removeSenderStorage,
} = useSenderStorage(() => {
  pushMessage({ type: 'warning', text: '差出人をこのブラウザに保存できませんでした' })
})
const removeSender = (): void => {
  if (removeSenderStorage()) {
    pushMessage({ type: 'success', text: '保存した差出人を削除しました' })
  } else {
    pushMessage({
      type: 'error',
      text: '保存した差出人を削除できませんでした。もう一度「保存した差出人を削除」を押してください',
    })
  }
}
const senderAddressIndex = ref<number>(0)
const senderEmailIndex = ref<number>(0)
const senderRelatedIndexes = ref<number[]>([])

const showQr = ref<boolean>(false)

// 差出人が変わったら、前の差出人に対する選択を引き継がない。
// 保存した差出人を復元したときも優先住所を選ぶため、起動時にも実行する
watch(
  sender,
  (contact) => {
    senderAddressIndex.value = preferredAddressIndex(contact)
    senderEmailIndex.value = 0
    senderRelatedIndexes.value = []
    if (!contact?.emails.length) showQr.value = false
  },
  { immediate: true },
)

const senderAddress = computed(() => formatAddressLines(sender.value, senderAddressIndex.value))
const senderEmail = computed(() => sender.value?.emails[senderEmailIndex.value]?.value ?? '')
const senderNames = computed(() => generateSenderName(sender.value, senderRelatedIndexes.value))
const senderZip = computed(() => pickZip(sender.value, senderAddressIndex.value))
/** QR コードを実際に印刷するか。メールアドレスがなければ印刷しない (名前の枠も縮めない) */
const printQr = computed(() => showQr.value && senderEmail.value !== '')
</script>

<template>
  <div class="wrap pa-4 h-screen d-flex flex-column">
    <v-row v-if="messages.length" class="flex-0-0">
      <v-col :cols="12">
        <v-alert
          v-for="(msg, i) in messages"
          :key="i"
          :model-value="true"
          :text="msg.text"
          :type="msg.type"
          class="message-item"
          closable
          @update:model-value="dismissMessage(i)"
        />
      </v-col>
    </v-row>
    <v-row class="flex-fill">
      <v-col :cols="8">
        <main class="d-flex flex-column ga-4 h-100">
          <nav>
            <template-select v-model="selectedTemplate" />
          </nav>
          <div class="flex-fill">
            <layout-preview
              :print-sender="printSender"
              :sender-address="senderAddress"
              :sender-email="senderEmail"
              :sender-names="senderNames"
              :sender-zip="senderZip"
              :print-qr="printQr"
              :template="selectedTemplate"
            />
          </div>
        </main>
      </v-col>
      <v-col :cols="4">
        <aside class="d-flex flex-column ga-4">
          <print-out />
          <sender-info
            :sender="sender"
            v-model:messages="messages"
            v-model:printSender="printSender"
            v-model:senderAddressIndex="senderAddressIndex"
            v-model:senderEmailIndex="senderEmailIndex"
            v-model:senderRelatedIndexes="senderRelatedIndexes"
            v-model:senderVCard="senderVCard"
            v-model:showQr="showQr"
            @remove-sender="removeSender"
          />
          <recipient-select />
        </aside>
      </v-col>
    </v-row>
  </div>
</template>

<style scoped>
.message-item + .message-item {
  margin-top: 8px;
}
</style>
