<script setup lang="ts">
import jaconv from 'jaconv'
import { computed } from 'vue'

import { fontToStyle, frameToStyle, mm } from '@/lib/style'

import type { PersonName } from '@/types/Name'
import type { TextElement } from '@/types/Templates'

const {
  element,
  names = [],
  honorific,
  isRecipient,
  printQr,
} = defineProps<{
  element?: TextElement
  honorific?: string
  isRecipient?: boolean
  /** 1 要素が 1 行。姓が空の行は姓の欄を空けて名を揃える */
  names?: PersonName[]
  printQr?: boolean
}>()

const baseStyle = computed(() => (element?.font ? fontToStyle(element.font) : {}))
const positionStyle = computed(() => {
  if (element?.frame) {
    const base = frameToStyle(element.frame)
    if (!isRecipient && printQr && element.direction !== 'horizontal') {
      base.height = mm(element.frame.height - 20)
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

const familyNameLength = computed(() => `${familyNameMax.value}em`)
const nameLength = computed(() => `${givenNameMax.value}em`)
const honorificLength = computed(() => honorific && honorific.length + 'em')
</script>

<template>
  <div
    :class="element?.direction !== 'horizontal' ? 'is-vertical' : 'is-horizontal'"
    class="names"
    :style="[baseStyle, positionStyle]"
  >
    <div v-for="(name, i) in names" :key="i" class="name-line">
      <span v-if="familyNameMax > 0" class="name-slot family-name">{{
        jaconv.toZen(name.familyName)
      }}</span>
      <span v-if="givenNameMax > 0" class="name-slot name">{{ jaconv.toZen(name.givenName) }}</span>
      <span v-if="honorific" class="name-slot honorific">{{ jaconv.toZen(honorific) }}</span>
    </div>
  </div>
</template>

<style scoped>
.names {
  position: absolute;
  display: flex;
  flex-direction: column;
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
