<script setup lang="ts">
import jaconv from 'jaconv'
import { computed } from 'vue'

import { fontToStyle, frameToStyle } from '@/lib/style'

import type { TextElement } from '@/types/Templates'

const { address, element } = defineProps<{ address?: string[]; element?: TextElement }>()

const baseStyle = computed(() => (element?.font ? fontToStyle(element.font) : {}))
const positionStyle = computed(() => (element?.frame ? frameToStyle(element.frame) : {}))
</script>

<template>
  <div
    :class="element?.direction !== 'horizontal' ? 'is-vertical' : 'is-horizontal'"
    class="address"
    :style="[baseStyle, positionStyle]"
  >
    <div v-for="(line, i) in address" :key="i" class="line">{{ jaconv.toZen(line) }}</div>
  </div>
</template>

<style scoped>
.address {
  position: absolute;
  display: flex;
  flex-direction: column;
  justify-content: center;
  line-height: 1.2;
}

.line {
  &:nth-child(n + 2) {
    text-align: end;
  }
}
</style>
