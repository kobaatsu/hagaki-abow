<script setup lang="ts">
import { computed } from 'vue'

import { toZipDigits } from '@/lib/address'
import { fontToStyle, frameToStyle } from '@/lib/style'

import type { Font, RecipientZipFrames } from '@/types/Templates'

const { font, frames, zip } = defineProps<{
  font?: Font
  frames?: RecipientZipFrames
  zip?: string
}>()

/** 1 桁目から順に並べた各桁の枠のスタイル */
const digitStyles = computed(() =>
  frames
    ? [
        frames.digit0,
        frames.digit1,
        frames.digit2,
        frames.digit3,
        frames.digit4,
        frames.digit5,
        frames.digit6,
      ].map(frameToStyle)
    : [],
)

// ベースのスタイル
const baseStyle = computed(() => (font ? fontToStyle(font) : {}))

/** 枠に入れる 7 桁。宛先がなければ空の枠だけ表示する */
const zipDigits = computed(() => toZipDigits(zip ?? ''))
</script>

<template>
  <div id="recipientZip" class="recipient-zip" :style="baseStyle">
    <div
      v-for="(style, index) in digitStyles"
      :class="`digit-${index}`"
      :key="index"
      :style="style"
      v-text="zipDigits[index]"
      class="digit"
    />
  </div>
</template>

<style scoped>
.digit {
  --digit-outline-width-upper: 0.6mm;
  --digit-outline-width-bottom: 0.4mm;

  position: absolute;
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 0;
  outline-width: var(--digit-outline-width-bottom);
  outline-style: solid;
  outline-color: var(--guide-element);
  outline-offset: calc(var(--digit-outline-width-bottom) / 2 * -1);
}

.digit-0,
.digit-1,
.digit-2 {
  outline-width: var(--digit-outline-width-upper);
  outline-offset: calc(var(--digit-outline-width-upper) / 2 * -1);
}

.digit-2:after {
  content: '';
  display: block;
  width: 1.2mm;
  height: 0.6mm;
  position: absolute;
  top: 4mm;
  left: 100%;
  background-color: var(--guide-element);
}
</style>
