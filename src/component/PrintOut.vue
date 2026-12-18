<script setup lang="ts">
import { computed, ref } from 'vue'

import { PRINT_OFFSET_LIMIT, ZERO_OFFSET } from '@/lib/printing'

import type { PrintOffset } from '@/types/Print'

/** 印刷のボタンと、印刷位置の調整 */
const offset = defineModel<PrintOffset>('offset', { required: true })
/** 位置合わせ用に、用紙に印刷済みの要素も印刷するか */
const showGuides = defineModel<boolean>('showGuides', { required: true })

const { canPrintCurrent, checkedCount } = defineProps<{
  /** 表示中の 1 枚を印刷できるか (宛先か差出人がある) */
  canPrintCurrent: boolean
  /** 印刷対象にチェックした宛先の数 */
  checkedCount: number
}>()

const emit = defineEmits<{ printCurrent: []; printChecked: [] }>()

/** ずれの図で 1mm を何 px で描くか。ずれが見えるよう、実際より大きく描く */
const PREVIEW_PX_PER_MM = 5

const isAdjustOpen = ref(false)

const isAdjusted = computed(() => offset.value.x !== 0 || offset.value.y !== 0)

const setX = (x: number | null): void => {
  offset.value = { ...offset.value, x: x ?? 0 }
}
const setY = (y: number | null): void => {
  offset.value = { ...offset.value, y: y ?? 0 }
}
/** ずれの図で、調整後の印刷面を置く位置 */
const printFaceStyle = computed(() => ({
  top: `${offset.value.y * PREVIEW_PX_PER_MM}px`,
  left: `${offset.value.x * PREVIEW_PX_PER_MM}px`,
}))

const reset = (): void => {
  offset.value = { ...ZERO_OFFSET }
}
</script>

<template>
  <section class="d-flex flex-column ga-2">
    <div class="d-flex ga-4 align-center">
      <v-dialog v-model="isAdjustOpen" max-width="400">
        <template v-slot:activator="{ props: activatorProps }">
          <v-badge
            :model-value="isAdjusted"
            class="me-auto"
            color="primary"
            dot
            location="top right"
          >
            <v-btn
              aria-label="印刷位置を調整"
              class="adjust-button"
              icon
              variant="flat"
              v-bind="activatorProps"
            >
              <v-icon>mdi-printer-pos-cog-outline</v-icon>
              <v-tooltip activator="parent" location="bottom">印刷位置を調整</v-tooltip>
            </v-btn>
          </v-badge>
        </template>
        <template #default>
          <v-card title="印刷位置の調整">
            <v-card-text>
              <p class="text-body-2 mb-3">
                印刷がずれるときに、印刷内容をまとめて動かします（0.1mm 単位、最大
                {{ PRINT_OFFSET_LIMIT }}mm）。設定はこのブラウザに保存されます。
              </p>
              <div class="print-control">
                <v-number-input
                  :max="PRINT_OFFSET_LIMIT"
                  :min="-PRINT_OFFSET_LIMIT"
                  :model-value="offset.x"
                  :precision="1"
                  :step="0.1"
                  class="offset-x"
                  hide-details
                  hide-input
                  variant="outlined"
                  @update:model-value="setX"
                />
                <v-number-input
                  :max="PRINT_OFFSET_LIMIT"
                  :min="-PRINT_OFFSET_LIMIT"
                  :model-value="offset.y"
                  :precision="1"
                  :step="0.1"
                  class="offset-y"
                  hide-details
                  hide-input
                  variant="outlined"
                  @update:model-value="setY"
                />
                <!-- ±ボタンはキーボードで操作できないため、値は入力欄でも変えられるようにする -->
                <v-number-input
                  :max="PRINT_OFFSET_LIMIT"
                  :min="-PRINT_OFFSET_LIMIT"
                  :model-value="offset.x"
                  :precision="1"
                  :step="0.1"
                  class="offset-x-mm"
                  control-variant="hidden"
                  density="compact"
                  hide-details
                  label="右へ"
                  suffix="mm"
                  variant="outlined"
                  @update:model-value="setX"
                />
                <v-number-input
                  :max="PRINT_OFFSET_LIMIT"
                  :min="-PRINT_OFFSET_LIMIT"
                  :model-value="offset.y"
                  :precision="1"
                  :step="0.1"
                  class="offset-y-mm"
                  control-variant="hidden"
                  density="compact"
                  hide-details
                  label="下へ"
                  suffix="mm"
                  variant="outlined"
                  @update:model-value="setY"
                />
                <div class="base">
                  <div class="print-face" :style="printFaceStyle" />
                </div>
                <v-btn
                  :disabled="!isAdjusted"
                  class="reset-btn"
                  prepend-icon="mdi-restore"
                  size="small"
                  variant="text"
                  @click="reset"
                >
                  元に戻す
                </v-btn>
              </div>
              <div class="mt-2">
                <v-switch
                  v-model="showGuides"
                  color="primary"
                  density="compact"
                  hide-details
                  label="位置合わせ用に枠も印刷する"
                />
              </div>
            </v-card-text>
            <v-card-actions>
              <v-btn text="閉じる" @click="isAdjustOpen = false" />
            </v-card-actions>
          </v-card>
        </template>
      </v-dialog>
      <v-btn
        :disabled="!canPrintCurrent"
        class="print-current-button"
        color="primary"
        prepend-icon="mdi-printer"
        variant="tonal"
        @click="emit('printCurrent')"
      >
        表示中の1枚を印刷
      </v-btn>
      <!-- 件数をボタンに添え、「表示中の1枚」ではなくこちらの印刷枚数だと分かるようにする -->
      <v-badge :content="checkedCount" :model-value="checkedCount > 0" bordered color="success">
        <v-btn
          :aria-label="`まとめて印刷（チェックした宛先 ${checkedCount} 件）`"
          :disabled="checkedCount === 0"
          class="print-checked-button"
          color="primary"
          prepend-icon="mdi-printer"
          @click="emit('printChecked')"
        >
          まとめて印刷
        </v-btn>
      </v-badge>
    </div>
  </section>
</template>

<style scoped>
.print-control {
  position: relative;
  height: 250px;
}

.offset-x,
.offset-y {
  position: absolute;
  margin: auto;
  width: 60px;
  height: 60px;
}

.offset-x {
  rotate: 90deg;
  top: 0;
  right: 0;
  left: 0;
}

.offset-y {
  rotate: 180deg;
  top: 0;
  right: 0;
  bottom: 0;
}

.offset-x-mm,
.offset-y-mm {
  position: absolute;
  width: 110px;
}

.offset-y-mm {
  right: 0;
  bottom: 0;
}

.base,
.print-face {
  position: absolute;
  width: 100px;
  height: 148px;
  border-width: 1px;
  border-style: solid;
}

.base {
  border-color: #000;
  inset: 0;
  margin: auto;
}

.print-face {
  border-color: #f00;
}

.reset-btn {
  position: absolute;
  bottom: 0;
}
</style>
