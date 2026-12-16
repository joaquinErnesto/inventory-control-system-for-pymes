import { describe, expect, it } from 'vitest'
import { defaultPerformanceRange, performanceParams } from './range'

describe('defaultPerformanceRange', () => {
  it('FR-REP-04: cubre los últimos 30 días, extremos incluidos', () => {
    const range = defaultPerformanceRange(new Date('2026-12-11T15:00:00'))

    expect(range.startInput).toBe('2026-11-12')
    expect(range.endInput).toBe('2026-12-11')
    expect(range.params).toEqual({
      start_date: '2026-11-12T00:00:00',
      end_date: '2026-12-11T23:59:59',
    })
  })

  it('D-06: usa días naturales locales inclusivos sin conversión a UTC', () => {
    const range = defaultPerformanceRange(new Date(2026, 11, 15, 23, 30))

    expect(range.startInput).toBe('2026-11-16')
    expect(range.endInput).toBe('2026-12-15')
    expect(range.params).toEqual({
      start_date: '2026-11-16T00:00:00',
      end_date: '2026-12-15T23:59:59',
    })
    expect(range.params.start_date).not.toMatch(/Z|[+-]\d{2}:\d{2}$/)
    expect(range.params.end_date).not.toMatch(/Z|[+-]\d{2}:\d{2}$/)
  })
})

describe('performanceParams', () => {
  it('FR-REP-04: envía fechas sin zona horaria y con los límites del día', () => {
    expect(performanceParams('2026-11-01', '2026-11-30')).toEqual({
      start_date: '2026-11-01T00:00:00',
      end_date: '2026-11-30T23:59:59',
    })
  })

  it('FR-REP-04: devuelve null cuando alguna fecha no es válida', () => {
    expect(performanceParams('', '2026-11-30')).toBeNull()
    expect(performanceParams('2026-11-01', '')).toBeNull()
    expect(performanceParams('no-es-fecha', '2026-11-30')).toBeNull()
  })
})
