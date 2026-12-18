<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { describeOffset, printChecklist } from '@/lib/printing'

import type { PrintJob, PrintOffset } from '@/types/Print'

/** 印刷前の確認ダイアログ。印刷設定の確認項目をすべてチェックすると印刷できる */
const open = defineModel<boolean>({ required: true })
const { heightMm, job, offset, showGuides, widthMm } = defineProps<{
  job: PrintJob | null
  widthMm: number
  heightMm: number
  offset: PrintOffset
  showGuides: boolean
}>()
const emit = defineEmits<{ confirm: [] }>()

const checklist = computed(() => printChecklist(widthMm, heightMm))
const checked = ref<boolean[]>([])
const allChecked = computed(
  () => checked.value.length === checklist.value.length && checked.value.every(Boolean),
)

// 開くたびに確認し直してもらう
watch(open, (value) => {
  if (value) checked.value = checklist.value.map(() => false)
})

const setChecked = (index: number, value: boolean | null): void => {
  checked.value = checked.value.map((c, i) => (i === index ? value === true : c))
}
</script>

<template>
  <v-dialog v-model="open" max-width="560">
    <v-card title="印刷前の確認">
      <v-card-text>
        <p v-if="job" class="mb-2 summary">
          {{ job.label }}（{{ job.sheets.length }} 枚）を印刷します。印刷位置の調整:
          {{ describeOffset(offset) }}
        </p>
        <v-alert
          v-if="showGuides"
          class="mb-2"
          density="compact"
          text="位置合わせ用に、切手や郵便番号の枠も印刷します。はがきではなく普通紙に印刷してください"
          type="info"
          variant="tonal"
        />
        <p>印刷ダイアログで、次の設定になっているか確認してください。</p>
        <v-list density="compact">
          <v-list-item v-for="(item, i) in checklist" :key="item.label" class="px-0">
            <v-checkbox
              :model-value="checked[i] ?? false"
              color="primary"
              density="compact"
              hide-details
              @update:model-value="setChecked(i, $event)"
            >
              <template #label>
                <span>
                  {{ item.label }}: <strong>{{ item.value }}</strong>
                  <small v-if="item.note" class="d-block text-medium-emphasis">
                    {{ item.note }}
                  </small>
                </span>
              </template>
            </v-checkbox>
          </v-list-item>
        </v-list>
      </v-card-text>
      <v-card-actions>
        <v-btn text="キャンセル" @click="open = false" />
        <v-btn
          color="primary"
          :disabled="!allChecked"
          prepend-icon="mdi-printer"
          text="印刷ダイアログを開く"
          variant="flat"
          @click="emit('confirm')"
        />
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
