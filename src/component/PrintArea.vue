<script setup lang="ts">
import { useStyleTag } from '@vueuse/core'
import { computed, watch } from 'vue'

import HagakiSheet from './HagakiSheet.vue'

import type { TemplateEntry } from '@/templates'
import type { PrintJob, PrintOffset, SenderPrintData } from '@/types/Print'

/**
 * 印刷用の領域。画面には出さず、印刷するときだけ表示する。
 * アプリの外 (body 直下) に置き、印刷時はそれ以外をすべて隠す。
 */
const { job, offset, sender, showGuides, template } = defineProps<{
  /** 印刷するはがき。null なら何も描かない (白紙になる) */
  job: PrintJob | null
  sender: SenderPrintData
  template?: TemplateEntry
  offset: PrintOffset
  /** 位置合わせ用に、用紙に印刷済みの要素 (切手・郵便番号の枠など) も印刷する */
  showGuides: boolean
}>()

/** 用紙サイズ。@page は要素に書けないため、head に style 要素を足して指定する */
const pageCss = computed(() =>
  template
    ? `@page { size: ${template.layout.width}mm ${template.layout.height}mm; margin: 0; }`
    : '',
)
const { css } = useStyleTag(pageCss.value)
watch(pageCss, (value) => {
  css.value = value
})
</script>

<template>
  <teleport to="body">
    <div class="print-root">
      <template v-if="template && job">
        <hagaki-sheet
          v-for="(recipient, i) in job.sheets"
          :key="i"
          class="print-sheet"
          :offset="offset"
          :recipient="recipient"
          :sender="sender"
          :show-guides="showGuides"
          :template="template"
        />
      </template>
    </div>
  </teleport>
</template>

<style>
.print-root {
  display: none;
}

@media print {
  html,
  body {
    margin: 0;
    padding: 0;
    background: none;
  }

  /* アプリ本体やダイアログ (body 直下に置かれる) を印刷しない */
  body > :not(.print-root) {
    display: none !important;
  }

  .print-root {
    display: block;
  }

  .print-sheet {
    break-after: page;
    print-color-adjust: exact;
  }

  .print-sheet:last-child {
    break-after: auto;
  }
}
</style>
