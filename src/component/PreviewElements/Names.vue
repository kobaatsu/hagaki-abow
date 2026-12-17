<script setup lang="ts">
import jaconv from 'jaconv'
import { computed } from 'vue'

import { fontToStyle, frameToStyle, mm } from '@/lib/style'

import type { PersonName } from '@/types/Name'
import type { Frame, TextElement } from '@/types/Templates'

/** QR コードとの間に空ける余白 (mm) */
const QR_GAP = 4

const {
  element,
  honorifics,
  isRecipient,
  names = [],
  organization,
  qrFrame,
} = defineProps<{
  element?: TextElement
  honorifics?: string[]
  isRecipient?: boolean
  /** 1 要素が 1 行。姓が空の行は姓の欄を空けて名を揃える */
  names?: PersonName[]
  organization?: string | null
  /** 印刷する QR コードの枠。縦書きの差出人名はこの枠の手前で終わるよう上に移動する */
  qrFrame?: Frame
}>()

const baseStyle = computed(() => (element?.font ? fontToStyle(element.font) : {}))
const positionStyle = computed(() => {
  if (element?.frame) {
    const base = frameToStyle(element.frame)
    if (!isRecipient && qrFrame && element.direction !== 'horizontal') {
      base.top = mm(qrFrame.top - QR_GAP - element.frame.height)
    }
    return base
  }
  return {}
})
const lineAlign = computed(() => {
  if (!isRecipient) return element?.align ?? 'end'
  return element?.align ? element.align : 'left'
})

/** 各行の中で最も長い文字数を欄の幅にする。0 なら欄を出さず、1 以上なら全行で欄を確保して揃える */
const maxLength = (values: string[]): number => Math.max(0, ...values.map((v) => v.length))

const familyNameMax = computed(() => maxLength(names.map((n) => n.familyName)))
const givenNameMax = computed(() => maxLength(names.map((n) => n.givenName)))
const honorificMax = computed(() => maxLength(honorifics ?? []))

const familyNameLength = computed(() => `${familyNameMax.value}em`)
const nameLength = computed(() => `${givenNameMax.value}em`)
const honorificLength = computed(() =>
  honorificMax.value > 0 ? `${honorificMax.value}em` : undefined,
)
</script>

<template>
  <div
    :class="element?.direction !== 'horizontal' ? 'is-vertical' : 'is-horizontal'"
    class="names"
    :style="[baseStyle, positionStyle]"
  >
    <div v-if="organization" class="organization-line">{{ organization }}</div>
    <div v-for="(name, i) in names" :key="i" class="name-line">
      <span v-if="familyNameMax > 0" class="name-slot family-name">{{
        jaconv.toZen(name.familyName)
      }}</span>
      <span v-if="givenNameMax > 0" class="name-slot name">{{ jaconv.toZen(name.givenName) }}</span>
      <span v-if="honorifics?.length" class="name-slot honorific">{{
        jaconv.toZen(honorifics[i] ?? '')
      }}</span>
    </div>
  </div>
</template>

<style scoped>
.names {
  position: absolute;
  display: flex;
  flex-direction: column;
  justify-content: center;
  line-height: 1.2;
}

.organization-line {
  font-size: 0.8em;
  text-align: left;
}

.name-line {
  text-align: v-bind(lineAlign);
}

.name-slot {
  display: inline-block;
  & + & {
    margin-inline-start: 0.5em;
  }
}

.family-name {
  inline-size: v-bind(familyNameLength);
}

.name {
  inline-size: v-bind(nameLength);
}

.honorific {
  inline-size: v-bind(honorificLength);
}
</style>
