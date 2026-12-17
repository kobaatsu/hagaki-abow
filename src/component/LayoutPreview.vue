<script setup lang="ts">
import { computed, ref } from 'vue'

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
import type { RecipientAtena } from '@/types/Recipient'

const { template, printSender } = defineProps<{
  printSender?: boolean
  /** プレビューに表示する宛先。宛先を読み込んでいなければ null */
  recipient?: RecipientAtena | null
  senderAddress?: string[]
  senderEmail?: string
  senderNames?: PersonName[]
  senderOrg?: string
  senderZip?: string
  printQr?: boolean
  template?: TemplateEntry
}>()

// 仮
const mode = 'mode-preview'

// 【開発用】印刷範囲の表示制御
const isVisible = ref(false)
const isPrintAreaVisible = computed(() =>
  isVisible.value ? 'is-print-area-visible' : 'is-print-area-hidden',
)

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
  <div :class="isPrintAreaVisible" class="preview h-100">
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
        :zip="recipient?.zip"
      />
      <template v-if="recipient">
        <preview-element-address
          :address="recipient.address"
          :element="template.elements.recipientAddress"
          class="print-area"
        />
        <preview-element-names
          :element="template.elements.recipientName"
          :honorifics="recipient.honorifics"
          :is-recipient="true"
          :names="recipient.names"
          :organization="recipient.organization"
          class="print-area"
        />
      </template>
      <template v-if="printSender">
        <preview-element-address
          :address="senderAddress"
          :element="template.elements.senderAddress"
          class="print-area"
        />
        <preview-element-names
          :element="template.elements.senderName"
          :is-recipient="false"
          :names="senderNames"
          :organization="senderOrg"
          :qr-frame="printQr ? template.elements.senderMailAddress.frame : undefined"
          class="print-area"
        />
        <preview-element-qrcode
          v-if="printQr"
          :element="template.elements.senderMailAddress"
          :mail="senderEmail"
          class="print-area"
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

/* 【開発用】印刷範囲をチェックする際に使用 */
.is-print-area-visible {
  .print-area {
    outline: 1px solid red;
  }
}
</style>
