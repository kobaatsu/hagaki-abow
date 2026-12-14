<script setup lang="ts">
import { computed } from 'vue'

import { mm } from '@/lib/style'
import {
  Address as PreviewElementAddress,
  Names as PreviewElementNames,
  Qrcode as PreviewElementQrcode,
  RecipientZip as PreviewElementRecipientZip,
  SenderZip as PreviewElementSenderZip,
  Stamp as PreviewElementStamp,
} from './PreviewElements'

import type { TemplateEntry } from '@/templates'
import type { PersonName } from '@/types/Name'

const { template, printSender } = defineProps<{
  printSender?: boolean
  senderAddress?: string[]
  senderEmail?: string
  senderNames?: PersonName[]
  senderZip?: string
  printQr?: boolean
  template?: TemplateEntry
}>()

// 仮
const mode = 'mode-preview'
const recipientAddress = ['東京都千代田区千代田1-2-3', 'あおぞらマンション301']
const recipientNames: PersonName[] = [
  { familyName: '佐藤', givenName: '太郎' },
  { familyName: '', givenName: '花子' },
  { familyName: '', givenName: '一太郎' },
]
const recipientHonorific = '様'

const sheetStyles = computed(() => {
  // 仮ズーム
  const styles: Record<string, string> = { zoom: '1.6' }
  if (template?.layout) {
    styles.width = mm(template?.layout?.width)
    styles.height = mm(template?.layout?.height)
  }
  return styles
})
</script>

<template>
  <div class="preview h-100">
    <div
      id="sheet"
      class="sheet position-relative"
      v-if="template?.layout"
      :class="mode"
      :style="sheetStyles"
    >
      <div id="printRange" class="print-range guide" />
      <div id="header" class="header">郵便はがき</div>
      <preview-element-stamp :layout="template.layout" />
      <preview-element-recipient-zip
        :font="template.elements.recipientZip.font"
        :frames="template.layout.recipientZip"
      />
      <preview-element-address
        :address="recipientAddress"
        :element="template.elements.recipientAddress"
      />
      <preview-element-names
        :honorific="recipientHonorific"
        :names="recipientNames"
        :element="template.elements.recipientName"
        :is-recipient="true"
      />
      <template v-if="printSender">
        <preview-element-address
          :address="senderAddress"
          :element="template.elements.senderAddress"
        />
        <preview-element-names
          :names="senderNames"
          :element="template.elements.senderName"
          :is-recipient="false"
          :print-qr="printQr"
        />
        <preview-element-qrcode
          v-if="printQr"
          :element="template.elements.senderMailAddress"
          :mail="senderEmail"
        />
      </template>
      <preview-element-sender-zip
        :font="template.elements.senderZip.font"
        :frames="template.layout.senderZip"
        :print-sender="printSender"
        :zip="senderZip"
      />
      <div id="footer" />
    </div>
  </div>
</template>

<style scoped>
.preview {
  background: var(--bg-preview);
  border: 1px solid var(--border);
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow: auto;
  align-items: center;
}

.sheet {
  background: #fff;
  box-shadow: 0 2px 10px rgb(0 0 0 / 15%);
  transition: zoom 0.3s;
}

.print-range {
  inset: 4mm;
}

.header {
  position: absolute;
  left: 44mm;
  top: 6mm;
  width: 31mm;
  font-size: 3mm;
  line-height: 1;
  letter-spacing: 2.8mm;
  color: var(--guide-element);
}
</style>
