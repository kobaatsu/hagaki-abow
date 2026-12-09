<script setup lang="ts">
import { templates } from '@/templates'

import type { TemplateEntry } from '@/templates'

const selectedTemplate = defineModel<TemplateEntry | undefined>()
</script>

<template>
  <section class="flex-fill">
    <v-select
      :items="templates"
      v-model="selectedTemplate"
      item-title="name"
      item-value="profile"
      return-object
      label="ひな形を選んでください"
    />
  </section>
</template>
