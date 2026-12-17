<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import LayoutPreview from '@/component/LayoutPreview.vue'
import PrintOut from '@/component/PrintOut.vue'
import RecipientSelect from '@/component/RecipientSelect.vue'
import SenderInfo from '@/component/SenderInfo.vue'
import TemplateSelect from '@/component/TemplateSelect.vue'
import { useRecipients } from '@/composables/useRecipients'
import { useSenderStorage } from '@/composables/useSenderStorage'
import { formatAddressLines, pickZip, preferredAddressIndex } from '@/lib/address'
import { generateNames } from '@/lib/name'
import { buildRecipientAtena, loadResultMessage } from '@/lib/recipient'
import { templates } from '@/templates/index.ts'

import type { TemplateEntry } from '@/templates/index.ts'
import type { Contact } from '@/types/Contact'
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
const printSenderOrg = ref(false)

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
    printSenderOrg.value = false
    senderRelatedIndexes.value = []
    if (!contact?.emails.length) showQr.value = false
  },
  { immediate: true },
)

const senderAddress = computed(() => formatAddressLines(sender.value, senderAddressIndex.value))
const senderEmail = computed(() => sender.value?.emails[senderEmailIndex.value]?.value ?? '')
const senderNames = computed(() => generateNames(sender.value, senderRelatedIndexes.value))
const senderOrg = computed(() =>
  printSenderOrg.value && sender.value?.organization ? sender.value.organization : '',
)
const senderZip = computed(() => pickZip(sender.value, senderAddressIndex.value))
/** QR コードを実際に印刷するか。メールアドレスがなければ印刷しない */
const printQr = computed(() => showQr.value && senderEmail.value !== '')

const {
  recipients,
  currentId: currentRecipientId,
  current: currentRecipient,
  add: addRecipients,
  clear: clearRecipients,
} = useRecipients()
const recipientAtena = computed(() =>
  currentRecipient.value
    ? buildRecipientAtena(
        currentRecipient.value.contact,
        currentRecipient.value.relatedNameIndexes,
        currentRecipient.value.honorific,
        currentRecipient.value.printOrg,
      )
    : null,
)
const loadRecipients = (contacts: Contact[], rejectedCount: number): void => {
  const { added, duplicated } = addRecipients(contacts)
  pushMessage(loadResultMessage(added, duplicated, rejectedCount))
}
const loadRecipientsError = (text: string): void => {
  pushMessage({ type: 'error', text })
}
</script>

<template>
  <div v-if="messages.length" class="messages pa-5">
    <v-alert
      v-for="(msg, i) in messages"
      :key="i"
      :model-value="true"
      :text="msg.text"
      :timeout="10000"
      :type="msg.type"
      class="message-item"
      closable
      timer="top"
      @update:model-value="dismissMessage(i)"
    />
  </div>
  <div class="wrap pa-4 h-screen d-flex flex-column">
    <v-row class="flex-fill flex-nowrap h-100">
      <v-col :cols="8">
        <main class="d-flex flex-column ga-4 h-100">
          <nav>
            <template-select v-model="selectedTemplate" />
          </nav>
          <div class="flex-fill">
            <layout-preview
              :print-qr="printQr"
              :print-sender="printSender"
              :recipient="recipientAtena"
              :sender-address="senderAddress"
              :sender-email="senderEmail"
              :sender-names="senderNames"
              :sender-org="senderOrg"
              :sender-zip="senderZip"
              :template="selectedTemplate"
            />
          </div>
        </main>
      </v-col>
      <v-col :cols="4" class="side-col">
        <aside class="side d-flex flex-column ga-4">
          <print-out />
          <sender-info
            :sender="sender"
            v-model:messages="messages"
            v-model:printSender="printSender"
            v-model:printSenderOrg="printSenderOrg"
            v-model:senderAddressIndex="senderAddressIndex"
            v-model:senderEmailIndex="senderEmailIndex"
            v-model:senderRelatedIndexes="senderRelatedIndexes"
            v-model:senderVCard="senderVCard"
            v-model:showQr="showQr"
            @remove-sender="removeSender"
          />
          <recipient-select
            v-model:currentId="currentRecipientId"
            v-model:recipients="recipients"
            @clear="clearRecipients"
            @load="loadRecipients"
            @load-error="loadRecipientsError"
          />
        </aside>
      </v-col>
    </v-row>
  </div>
</template>

<style scoped>
.messages {
  position: absolute;
  top: 0;
  left: 0;
  width: 100vw;
  z-index: 999;
  opacity: 0.9;
  /* アラートの周りの余白では、下にあるひな形の選択や印刷ボタンを押せるようにする */
  pointer-events: none;
}

.message-item {
  pointer-events: auto;
}

.message-item + .message-item {
  margin-top: 8px;
}

/* 右カラムを画面の高さに収め、宛先一覧が残りの高さでスクロールするようにする */
.side-col {
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.side {
  flex: 1 1 auto;
  min-height: 0;
}
</style>
