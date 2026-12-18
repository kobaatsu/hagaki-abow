<script setup lang="ts">
import { computed, ref } from 'vue'

import HagakiSheet from './HagakiSheet.vue'

import type { TemplateEntry } from '@/templates'
import type { SenderPrintData } from '@/types/Print'
import type { RecipientAtena } from '@/types/Recipient'

const { recipient = null } = defineProps<{
  /** プレビューに表示する宛先。宛先を読み込んでいなければ null */
  recipient?: RecipientAtena | null
  sender: SenderPrintData
  template?: TemplateEntry
}>()

// 【開発用】印刷範囲の表示制御
const isVisible = ref(false)
const isPrintAreaVisible = computed(() =>
  isVisible.value ? 'is-print-area-visible' : 'is-print-area-hidden',
)
</script>

<template>
  <div :class="isPrintAreaVisible" class="preview h-100">
    <hagaki-sheet
      v-if="template"
      class="preview-sheet"
      :recipient="recipient"
      :sender="sender"
      :template="template"
    >
      <div class="print-range guide" />
    </hagaki-sheet>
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

.preview-sheet {
  flex-shrink: 0;
  box-shadow: 0 2px 10px rgb(0 0 0 / 15%);
  /* 仮ズーム */
  zoom: 1.6;
  transition: zoom 0.3s;
}

.print-range {
  inset: 4mm;
}

/* 【開発用】印刷範囲をチェックする際に使用 */
.is-print-area-visible {
  :deep(.print-area) {
    outline: 1px solid red;
  }
}
</style>
