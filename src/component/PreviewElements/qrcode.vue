<script setup lang="ts">
import QrcodeVue from 'qrcode.vue'
import { computed } from 'vue'

import { frameToStyle } from '@/lib/style'
import type { QrcodeElement } from '@/types/Templates'

const { element, mail } = defineProps<{ element?: QrcodeElement; mail?: string }>()

const frameStyle = computed(() => (element?.frame ? frameToStyle(element.frame) : {}))
</script>

<template>
  <div v-if="mail" class="mail-qr-code" :style="frameStyle">
    <p><v-icon icon="mdi-email" size="10" /><span>MAIL</span></p>
    <qrcode-vue :value="mail" level="M" render-as="canvas" />
  </div>
</template>

<style scoped>
.mail-qr-code {
  position: absolute;
  width: 100%;

  :global(canvas) {
    width: 100% !important;
    height: auto !important;
    aspect-ratio: 1/1;
  }

  p {
    margin: 0;
    font-size: 10px;
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 2px;
  }
}
</style>
