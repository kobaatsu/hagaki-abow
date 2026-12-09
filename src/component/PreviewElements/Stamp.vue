<script setup lang="ts">
import { computed } from 'vue'

import { frameToStyle } from '@/lib/style'

import type { Layout } from '@/types/Templates'

const { layout } = defineProps<{ layout?: Layout }>()

const stampGuideStyles = computed(() => {
  if (!layout) return {}
  return {
    ...frameToStyle(layout.stamp.frame),
    outlineColor: layout.stamp.frameColor || '#000',
  }
})
</script>

<template>
  <div id="stamp" class="guide-stamp position-absolute" :style="stampGuideStyles" />
</template>

<style scoped>
.guide-stamp {
  --stamp-outline-width: 0.4mm;
  outline-style: dashed;
  outline-width: var(--stamp-outline-width);
  outline-offset: calc(var(--stamp-outline-width) / 2 * -1);
}
</style>
