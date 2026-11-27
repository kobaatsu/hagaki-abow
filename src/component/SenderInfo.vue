<script setup lang="ts">
const showQr = defineModel()
</script>

<template>
  <section>
    <v-card title="差出人">
      <v-card-text>
        <v-switch color="primary" label="差出人を印刷する" />
        <v-switch v-model="showQr" color="primary" label="メールのQRコードを表示する" />
        <v-file-input
          density="compact"
          label="vCardを選択"
          prepend-icon="mdi-card-account-details-outline"
        />
      </v-card-text>
    </v-card>
  </section>
</template>
