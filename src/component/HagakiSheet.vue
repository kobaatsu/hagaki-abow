<script setup lang="ts">
import { computed } from 'vue'

import { frameToStyle, mm } from '@/lib/style'
import {
  Address as PreviewElementAddress,
  Names as PreviewElementNames,
  Qrcode as PreviewElementQrcode,
  RecipientZip as PreviewElementRecipientZip,
  SenderZip as PreviewElementSenderZip,
  Stamp as PreviewElementStamp,
} from './PreviewElements'

import type { TemplateEntry } from '@/templates'
import type { PrintOffset, SenderPrintData } from '@/types/Print'
import type { RecipientAtena } from '@/types/Recipient'

/**
 * はがき 1 枚。プレビューと印刷で共用する。
 * 印刷では用紙に印刷済みの要素 (切手・郵便番号の枠など) を消し、位置の調整を反映する。
 */
const {
  offset,
  recipient,
  sender,
  showGuides = true,
  template,
} = defineProps<{
  /** 宛先。宛先を読み込んでいなければ null */
  recipient: RecipientAtena | null
  sender: SenderPrintData
  template: TemplateEntry
  /** 用紙に印刷済みの要素 (切手・郵便番号の枠・「郵便はがき」の文字) を描くか */
  showGuides?: boolean
  /** 印刷位置の調整。中身をまとめて動かす */
  offset?: PrintOffset
}>()

const sheetStyles = computed(() => ({
  width: mm(template.layout.width),
  height: mm(template.layout.height),
}))

const headerStyles = computed(() => frameToStyle(template.layout.header.frame))

const contentStyles = computed(() =>
  offset && (offset.x !== 0 || offset.y !== 0)
    ? { transform: `translate(${mm(offset.x)}, ${mm(offset.y)})` }
    : {},
)
</script>

<template>
  <div class="sheet" :class="{ 'is-guides-hidden': !showGuides }" :style="sheetStyles">
    <div class="sheet-content" :style="contentStyles">
      <template v-if="showGuides">
        <div class="header" :style="headerStyles">郵便はがき</div>
        <preview-element-stamp :layout="template.layout" />
      </template>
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
      <template v-if="sender.printSender">
        <preview-element-address
          :address="sender.address"
          :element="template.elements.senderAddress"
          class="print-area"
        />
        <preview-element-names
          :element="template.elements.senderName"
          :is-recipient="false"
          :names="sender.names"
          :organization="sender.organization"
          :qr-frame="sender.printQr ? template.elements.senderMailAddress.frame : undefined"
          class="print-area"
        />
        <preview-element-qrcode
          v-if="sender.printQr"
          :element="template.elements.senderMailAddress"
          :mail="sender.email"
          class="print-area"
        />
      </template>
      <preview-element-sender-zip
        :font="template.elements.senderZip.font"
        :frames="template.layout.senderZip"
        :print-sender="sender.printSender"
        :zip="sender.zip"
      />
    </div>
    <slot />
  </div>
</template>

<style scoped>
.sheet {
  position: relative;
  overflow: hidden;
  background: #fff;
}

.sheet-content {
  position: absolute;
  inset: 0;
}

/* 郵便番号の枠は数字と同じ要素に描いているため、枠の色だけ消す */
.is-guides-hidden {
  --guide-element: transparent;
}

.header {
  position: absolute;
  display: flex;
  align-items: center;
  font-size: 3mm;
  line-height: 1;
  letter-spacing: 2.8mm;
  color: var(--guide-element);
}
</style>
