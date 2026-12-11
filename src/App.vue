<script setup lang="ts">
import { computed, ref } from 'vue'

import LayoutPreview from '@/component/LayoutPreview.vue'
import PrintOut from '@/component/PrintOut.vue'
import RecipientSelect from '@/component/RecipientSelect.vue'
import SenderInfo from '@/component/SenderInfo.vue'
import TemplateSelect from '@/component/TemplateSelect.vue'
import { formatAddress, pickZip } from '@/lib/address'
import { generateSenderName } from '@/lib/name'

import { templates } from '@/templates/index.ts'

import type { TemplateEntry } from '@/templates/index.ts'
import type { Contact } from '@/types/Contact'
import type { VAlert } from 'vuetify/components'

export interface Message {
  type: VAlert['type']
  text: string
}

const messages = ref<Message[]>([])

const defaultTemplate = templates[0]
const selectedTemplate = ref<TemplateEntry | undefined>(defaultTemplate)

const printSender = ref(false)
const sender = ref<Contact | null>(null)
const senderAddressIndex = ref<number>(0)
const senderEmailIndex = ref<number>(0)
const senderRelatedIndexes = ref<number[]>([])

const showQr = ref<boolean>(false)

const senderAddress = computed(() => formatAddress(sender.value, senderAddressIndex.value, false))
const senderEmail = computed(() => sender.value?.emails?.[senderEmailIndex.value]?.value ?? '')
const senderNames = computed(() => generateSenderName(sender.value, senderRelatedIndexes.value))
const senderZip = computed(() => pickZip(sender.value, senderAddressIndex.value))
</script>

<template>
  <div class="wrap pa-4 h-screen d-flex flex-column">
    <v-row v-if="messages.length" class="flex-0-0">
      <v-col :cols="12">
        <v-alert v-for="msg in messages" :key="msg.text" :text="msg.text" :type="msg.type" />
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
              :show-qr="showQr"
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
