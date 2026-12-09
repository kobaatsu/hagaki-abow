<script setup lang="ts">
import jaconv from 'jaconv'
import { computed } from 'vue'

import { fontToStyle, frameToStyle, mm } from '@/lib/style'

import type { TextElement } from '@/types/Templates'

const { element, familyName, names, honorific, isRecipient, showQr } = defineProps<{
  element?: TextElement
  familyName?: string
  honorific?: string
  isRecipient?: boolean
  names?: string[]
  showQr?: boolean
}>()

const baseStyle = computed(() => (element?.font ? fontToStyle(element.font) : {}))
const positionStyle = computed(() => {
  if (element?.frame) {
    const base = frameToStyle(element.frame)
    if (!isRecipient && showQr && element.direction !== 'horizontal') {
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

const familyNameLength = computed(() => familyName && familyName.length + 'em')
const nameLength = computed(() => names?.length && Math.max(...names?.map((n) => n.length)) + 'em')
const honorificLength = computed(() => honorific && honorific.length + 'em')
</script>

<template>
  <div
    :class="element?.direction !== 'horizontal' ? 'is-vertical' : 'is-horizontal'"
    class="names"
    :style="[baseStyle, positionStyle]"
  >
    <div v-for="(name, i) in names" :key="i" class="name-line">
      <span v-if="familyName" class="name-slot family-name"
        ><template v-if="i === 0">{{ jaconv.toZen(familyName) }}</template></span
      >
      <span v-if="name" class="name-slot name">{{ jaconv.toZen(name) }}</span>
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
