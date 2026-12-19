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
      label="ひな形を選んでください"
      return-object
      variant="underlined"
    />
  </section>
</template>
