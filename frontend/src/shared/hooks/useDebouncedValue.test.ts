import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useDebouncedValue } from './useDebouncedValue'

describe('useDebouncedValue', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('FR-PROD-03: entrega el valor solo después de 300 ms sin cambios', () => {
    const { result, rerender } = renderHook(
      ({ value }: { value: string }) => useDebouncedValue(value, 300),
      { initialProps: { value: '' } },
    )

    expect(result.current).toBe('')

    rerender({ value: 'leche' })
    expect(result.current).toBe('')

    act(() => {
      vi.advanceTimersByTime(299)
    })
    expect(result.current).toBe('')

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(result.current).toBe('leche')
  })

  it('FR-PROD-03: descarta valores intermedios y conserva el último', () => {
    const { result, rerender } = renderHook(
      ({ value }: { value: string }) => useDebouncedValue(value, 300),
      { initialProps: { value: '' } },
    )

    rerender({ value: 'l' })
    act(() => {
      vi.advanceTimersByTime(100)
    })

    rerender({ value: 'le' })
    act(() => {
      vi.advanceTimersByTime(100)
    })

    rerender({ value: 'lec' })
    act(() => {
      vi.advanceTimersByTime(299)
    })

    expect(result.current).toBe('')

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(result.current).toBe('lec')
  })
})
