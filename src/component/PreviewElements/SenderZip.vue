<script setup lang="ts">
import { computed } from 'vue'

import { toZipDigits } from '@/lib/address'
import { fontToStyle, frameToStyle } from '@/lib/style'

import type { Font, SenderZipFrames } from '@/types/Templates'

const { font, frames, zip, printSender } = defineProps<{
  font?: Font
  frames?: SenderZipFrames
  printSender?: boolean
  zip?: string
}>()

/** 枠(3桁/4桁)のスタイル */
const digitStyles = computed(() =>
  frames ? [frames.digit0_2, frames.digit3_6].map(frameToStyle) : [],
)

// ベースのスタイル
const baseStyle = computed(() => (font ? fontToStyle(font) : {}))

/** 枠に入れる 7 桁。差出人を印刷しないときは空の枠だけ表示する */
const digits = computed(() => toZipDigits(printSender && zip ? zip : ''))
</script>

<template>
  <div id="senderZip" class="sender-zip" :style="baseStyle">
    <div class="digit digit-0_2" :style="digitStyles[0]">
      <span v-for="(d, i) in digits.slice(0, 3)" :key="i">{{ d }}</span>
    </div>
    <div class="digit digit-3_6" :style="digitStyles[1]">
      <span v-for="(d, i) in digits.slice(3)" :key="i">{{ d }}</span>
    </div>
  </div>
</template>

<style scoped>
.sender-zip {
  line-height: 0;
}

.digit {
  position: absolute;
  display: flex;
  outline-style: dashed;
  outline-color: var(--guide-element);
  outline-offset: -0.15mm;
  outline-width: 0.3mm;

  span {
    position: relative;
    display: flex;
    height: 100%;
    align-items: center;
    justify-content: center;
    flex: 1;
  }

  span::after {
    content: '';
    display: block;
    position: absolute;
    border-right: 0.3mm dashed var(--guide-element);
    height: 100%;
    top: 0;
    right: 0;
  }

  span:last-child::after {
    content: none;
  }
}
</style>
