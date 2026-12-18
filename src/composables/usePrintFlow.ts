import { useEventListener } from '@vueuse/core'
import { computed, nextTick, ref } from 'vue'

import { isPrintShortcut } from '@/lib/printing'

import type { PrintJob } from '@/types/Print'

/**
 * 印刷の流れ (確認ダイアログ → 印刷用の領域に描画 → ブラウザの印刷) をまとめる。
 *
 * - 印刷用の領域には、印刷中でなければ defaultJob (表示中の 1 枚) を描画しておく。
 *   メニューの「ファイル > プリント」は止められないが、これで白紙にならない
 * - Cmd+P / Ctrl+P は止めて、確認ダイアログから印刷させる
 *
 * @param defaultJob ショートカットやメニューから印刷されたときの対象。印刷できるものがなければ null
 * @param onNothingToPrint ショートカットで印刷しようとしたが、印刷できるものがなかった
 */
export const usePrintFlow = (defaultJob: () => PrintJob | null, onNothingToPrint: () => void) => {
  /** 確認ダイアログで確認中の印刷 */
  const pendingJob = ref<PrintJob | null>(null)
  /** 確認が済み、印刷用の領域に描画している印刷 */
  const activeJob = ref<PrintJob | null>(null)

  /** 印刷用の領域に描画するもの */
  const printingJob = computed(() => activeJob.value ?? defaultJob())

  const isConfirming = computed({
    get: () => pendingJob.value !== null,
    set: (open) => {
      if (!open) pendingJob.value = null
    },
  })

  /** 確認ダイアログを開く。確認中なら何もしない */
  const requestPrint = (job: PrintJob): void => {
    if (pendingJob.value !== null || job.sheets.length === 0) return
    pendingJob.value = job
  }

  /** 確認ダイアログで了承された。印刷用の領域を描き直してからブラウザの印刷を開く */
  const confirmPrint = async (): Promise<void> => {
    const job = pendingJob.value
    if (job === null) return
    pendingJob.value = null
    activeJob.value = job
    await nextTick()
    window.print()
  }

  useEventListener(window, 'keydown', (event: KeyboardEvent) => {
    if (!isPrintShortcut(event)) return
    event.preventDefault()
    const job = defaultJob()
    if (job === null) {
      onNothingToPrint()
      return
    }
    requestPrint(job)
  })

  useEventListener(window, 'afterprint', () => {
    activeJob.value = null
  })

  return { pendingJob, printingJob, isConfirming, requestPrint, confirmPrint }
}
