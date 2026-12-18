import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { effectScope, nextTick } from 'vue'

import { STORAGE_KEY_PRINT_OFFSET } from '@/constants'
import { PRINT_OFFSET_LIMIT } from '@/lib/printing'

import { usePrintOffset } from '../usePrintOffset'

const scopes: ReturnType<typeof effectScope>[] = []
const setup = () => {
  const scope = effectScope()
  scopes.push(scope)
  const result = scope.run(() => usePrintOffset(vi.fn()))
  if (result === undefined) throw new Error('setup failed')
  return result
}

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  scopes.splice(0).forEach((scope) => scope.stop())
})

describe('usePrintOffset', () => {
  it('保存がなければ調整なしで、localStorage にも書き込まない', () => {
    expect(setup().offset.value).toEqual({ x: 0, y: 0 })
    expect(localStorage.getItem(STORAGE_KEY_PRINT_OFFSET)).toBeNull()
  })

  it('保存してあった値を読む', () => {
    localStorage.setItem(STORAGE_KEY_PRINT_OFFSET, JSON.stringify({ x: 1.5, y: -0.5 }))
    expect(setup().offset.value).toEqual({ x: 1.5, y: -0.5 })
  })

  it('保存値が壊れていれば調整なし、範囲外なら範囲に収める', () => {
    localStorage.setItem(STORAGE_KEY_PRINT_OFFSET, '{broken')
    expect(setup().offset.value).toEqual({ x: 0, y: 0 })
    localStorage.setItem(STORAGE_KEY_PRINT_OFFSET, JSON.stringify({ x: 99, y: 'a' }))
    expect(setup().offset.value).toEqual({ x: PRINT_OFFSET_LIMIT, y: 0 })
  })

  it('変えた値は丸めて範囲に収め、保存する', async () => {
    const { offset } = setup()
    offset.value = { x: 1.26, y: -50 }
    expect(offset.value).toEqual({ x: 1.3, y: -PRINT_OFFSET_LIMIT })
    // localStorage への書き込みは次の tick
    await nextTick()
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY_PRINT_OFFSET) ?? '')).toEqual({
      x: 1.3,
      y: -PRINT_OFFSET_LIMIT,
    })
  })

  it('調整なしに戻したら、保存キーを消す', async () => {
    localStorage.setItem(STORAGE_KEY_PRINT_OFFSET, JSON.stringify({ x: 1.5, y: -0.5 }))
    const { offset } = setup()
    offset.value = { x: 0, y: 0.04 }
    expect(offset.value).toEqual({ x: 0, y: 0 })
    await nextTick()
    expect(localStorage.getItem(STORAGE_KEY_PRINT_OFFSET)).toBeNull()
  })
})
