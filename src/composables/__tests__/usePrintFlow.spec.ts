import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { effectScope, ref } from 'vue'

import { usePrintFlow } from '../usePrintFlow'

import type { PrintJob } from '@/types/Print'

const CURRENT: PrintJob = { label: '表示中の1枚', sheets: [null] }
const CHECKED: PrintJob = { label: 'チェックした宛先', sheets: [null, null] }

const scopes: ReturnType<typeof effectScope>[] = []
const setup = (initial: PrintJob | null = CURRENT) => {
  const defaultJob = ref<PrintJob | null>(initial)
  const onNothingToPrint = vi.fn<() => void>()
  const scope = effectScope()
  scopes.push(scope)
  const flow = scope.run(() => usePrintFlow(() => defaultJob.value, onNothingToPrint))
  if (flow === undefined) throw new Error('setup failed')
  return { flow, defaultJob, onNothingToPrint }
}

const pressPrint = (init: KeyboardEventInit = { key: 'p', metaKey: true }) => {
  const event = new KeyboardEvent('keydown', { ...init, cancelable: true })
  window.dispatchEvent(event)
  return event
}

let print: ReturnType<typeof vi.spyOn>
beforeEach(() => {
  print = vi.spyOn(window, 'print').mockImplementation(() => {})
})

afterEach(() => {
  scopes.splice(0).forEach((scope) => scope.stop())
  vi.restoreAllMocks()
})

describe('usePrintFlow', () => {
  it('印刷中でなければ、印刷用の領域には表示中の 1 枚を描く', () => {
    const { flow, defaultJob } = setup()
    expect(flow.printingJob.value).toEqual(CURRENT)
    defaultJob.value = null
    expect(flow.printingJob.value).toBeNull()
  })

  it('確認ダイアログで了承されたら、その印刷を描いてからブラウザの印刷を開く', async () => {
    const { flow } = setup()
    flow.requestPrint(CHECKED)
    expect(flow.isConfirming.value).toBe(true)
    expect(print).not.toHaveBeenCalled()

    await flow.confirmPrint()
    expect(flow.isConfirming.value).toBe(false)
    expect(flow.printingJob.value).toEqual(CHECKED)
    expect(print).toHaveBeenCalledOnce()

    window.dispatchEvent(new Event('afterprint'))
    expect(flow.printingJob.value).toEqual(CURRENT)
  })

  it('キャンセルしたら印刷しない', async () => {
    const { flow } = setup()
    flow.requestPrint(CHECKED)
    flow.isConfirming.value = false
    expect(flow.pendingJob.value).toBeNull()
    await flow.confirmPrint()
    expect(print).not.toHaveBeenCalled()
  })

  it('確認中は別の印刷を受け付けず、0 枚の印刷は確認しない', () => {
    const { flow } = setup()
    flow.requestPrint({ label: '空', sheets: [] })
    expect(flow.isConfirming.value).toBe(false)
    flow.requestPrint(CHECKED)
    flow.requestPrint(CURRENT)
    expect(flow.pendingJob.value).toEqual(CHECKED)
  })

  it('Cmd+P / Ctrl+P を止めて、表示中の 1 枚の確認ダイアログを開く', () => {
    const { flow } = setup()
    const event = pressPrint({ key: 'p', ctrlKey: true })
    expect(event.defaultPrevented).toBe(true)
    expect(flow.pendingJob.value).toEqual(CURRENT)
  })

  it('印刷できるものがなければ、ショートカットを止めて知らせる', () => {
    const { flow, onNothingToPrint } = setup(null)
    const event = pressPrint()
    expect(event.defaultPrevented).toBe(true)
    expect(onNothingToPrint).toHaveBeenCalledOnce()
    expect(flow.isConfirming.value).toBe(false)
  })

  it('ほかのキーは止めない', () => {
    const { flow } = setup()
    const event = pressPrint({ key: 'p', metaKey: true, shiftKey: true })
    expect(event.defaultPrevented).toBe(false)
    expect(flow.isConfirming.value).toBe(false)
  })
})
