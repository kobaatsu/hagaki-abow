<script setup lang="ts">
import { ref } from 'vue'

import LayoutPreview from '@/component/LayoutPreview.vue'
import PrintOut from '@/component/PrintOut.vue'
import RecipientSelect from '@/component/RecipientSelect.vue'
import SenderInfo from '@/component/SenderInfo.vue'
import TemplateSelect from '@/component/TemplateSelect.vue'
import { templates } from '@/templates/index.ts'

import type { TemplateEntry } from '@/templates/index.ts'
import type { VAlert } from 'vuetify/components'

const messages = ref<{ type: VAlert['type']; text: string }[]>([])

const defaultTemplate = templates[0]
const selectedTemplate = ref<TemplateEntry | undefined>(defaultTemplate)
const showQr = ref(false)
</script>

<template>
  <div class="wrap pa-4 h-screen d-flex flex-column">
    <v-row v-if="messages.length" class="flex-0-0">
      <v-col :cols="12">
        <v-alert v-for="msg in messages" :key="msg.text" :text="msg.text" :type="msg.type" />
      </v-col>
    </v-row>
    <v-row class="flex-fill">
      <v-col :cols="8">
        <main class="d-flex flex-column ga-4 h-100">
          <nav>
            <template-select v-model="selectedTemplate" />
          </nav>
          <div class="flex-fill">
            <layout-preview :template="selectedTemplate" :show-qr="showQr" />
          </div>
        </main>
      </v-col>
      <v-col :cols="4">
        <aside class="d-flex flex-column ga-4">
          <print-out />
          <sender-info v-model="showQr" />
          <recipient-select />
        </aside>
      </v-col>
    </v-row>
  </div>
</template>
