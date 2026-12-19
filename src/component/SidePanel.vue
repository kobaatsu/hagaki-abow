<script setup lang="ts">
import { NEW_ISSUE_URL, REPOSITORY_URL } from '@/constants'

/** パネルを開いているか */
const open = defineModel<boolean>('open', { required: true })
/** 起動時にパネルを開くか */
const showOnStartup = defineModel<boolean>('showOnStartup', { required: true })
const emit = defineEmits<{ 'open-help': [] }>()

/** パネルを閉じてからヘルプを開く (パネルとダイアログを重ねない) */
const openHelp = (): void => {
  open.value = false
  emit('open-help')
}
</script>

<template>
  <v-layout>
    <v-navigation-drawer v-model="open" :width="320" location="left" temporary>
      <div class="pa-4">
        <h1 class="app-title text-h6">葉書AB on Web</h1>
        <v-list nav>
          <v-list-item
            class="help-item"
            prepend-icon="mdi-help-circle-outline"
            title="このアプリの使い方"
            @click="openHelp"
          />
          <v-list-item
            :href="NEW_ISSUE_URL"
            append-icon="mdi-open-in-new"
            class="issue-link"
            prepend-icon="mdi-bug-outline"
            rel="noopener noreferrer"
            target="_blank"
            title="不具合を報告"
          />
          <v-list-item
            :href="REPOSITORY_URL"
            append-icon="mdi-open-in-new"
            class="repository-link"
            prepend-icon="mdi-github"
            rel="noopener noreferrer"
            target="_blank"
            title="GitHub"
          />
        </v-list>
        <v-divider class="my-2" />
        <v-switch
          v-model="showOnStartup"
          class="startup-switch"
          color="primary"
          density="compact"
          hide-details
          label="起動時にこのパネルを表示する"
        />
      </div>
    </v-navigation-drawer>
  </v-layout>
</template>

<style scoped>
.app-title {
  white-space: nowrap;
}

.startup-switch :global(label) {
  white-space: nowrap;
}
</style>
