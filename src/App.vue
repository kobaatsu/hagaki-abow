<script setup lang="ts">
import { useStorage } from '@vueuse/core'
import { computed, ref, watch } from 'vue'

import LayoutPreview from '@/component/LayoutPreview.vue'
import PrintOut from '@/component/PrintOut.vue'
import RecipientSelect from '@/component/RecipientSelect.vue'
import SenderInfo from '@/component/SenderInfo.vue'
import TemplateSelect from '@/component/TemplateSelect.vue'
import { formatAddressLines, pickZip, preferredAddressIndex } from '@/lib/address'
import { generateSenderName } from '@/lib/name'

import { templates } from '@/templates/index.ts'

import type { TemplateEntry } from '@/templates/index.ts'
import type { Contact } from '@/types/Contact'
import type { Message } from '@/types/Message'

const messages = ref<Message[]>([])
const dismissMessage = (index: number): void => {
  messages.value = messages.value.filter((_m, i) => i !== index)
}

const defaultTemplate = templates[0]
const selectedTemplate = ref<TemplateEntry | undefined>(defaultTemplate)

const printSender = ref(false)
const sender = useStorage<Contact | null>('sender', null, localStorage, { mergeDefaults: true })
const senderAddressIndex = ref<number>(0)
const senderEmailIndex = ref<number>(0)
const senderRelatedIndexes = ref<number[]>([])

const showQr = ref<boolean>(false)

// 差出人が変わったら、前の差出人に対する選択を引き継がない
watch(sender, (contact) => {
  senderAddressIndex.value = preferredAddressIndex(contact)
  senderEmailIndex.value = 0
  senderRelatedIndexes.value = []
  if (!contact?.emails.length) showQr.value = false
})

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
          closable
          :model-value="true"
          :text="msg.text"
          :type="msg.type"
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
            v-model:messages="messages"
            v-model:printSender="printSender"
            v-model:sender="sender"
            v-model:senderAddressIndex="senderAddressIndex"
            v-model:senderEmailIndex="senderEmailIndex"
            v-model:senderRelatedIndexes="senderRelatedIndexes"
            v-model:showQr="showQr"
          />
          <recipient-select />
        </aside>
      </v-col>
    </v-row>
  </div>
</template>
