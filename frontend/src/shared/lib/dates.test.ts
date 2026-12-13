import { describe, expect, it } from 'vitest'
import {
  endOfDayParam,
  formatDate,
  formatDateTime,
  startOfDayParam,
  todayRange,
} from './dates'

describe('formatDateTime', () => {
  it('FR-DASH-01: muestra la fecha y la hora en es', () => {
    expect(formatDateTime('2026-11-22T10:36:00')).toBe('22 nov 2026, 10:36')
  })

  it('FR-DASH-01: muestra un guion cuando la fecha no es válida', () => {
    expect(formatDateTime(null)).toBe('—')
    expect(formatDateTime('sin-fecha')).toBe('—')
  })
})

describe('formatDate', () => {
  it('FR-DASH-01: muestra solo la fecha en es', () => {
    expect(formatDate('2026-12-05')).toBe('5 dic 2026')
  })

  it('FR-DASH-01: muestra un guion cuando no hay fecha o no es válida', () => {
    expect(formatDate(null)).toBe('—')
    expect(formatDate('sin-fecha')).toBe('—')
  })
})

describe('todayRange', () => {
  it('FR-DASH-01: usa el día local completo sin zona horaria', () => {
    const range = todayRange(new Date(2026, 11, 7, 15, 30))

    expect(range).toEqual({
      start_date: '2026-12-07T00:00:00',
      end_date: '2026-12-07T23:59:59',
    })
    expect(range.start_date).not.toContain('Z')
    expect(range.end_date).not.toContain('Z')
  })
})

describe('date filter boundaries', () => {
  it('FR-MOV-02: convierte el día local sin zona horaria', () => {
    expect(startOfDayParam('2026-11-01')).toBe('2026-11-01T00:00:00')
    expect(endOfDayParam('2026-11-30')).toBe('2026-11-30T23:59:59')
  })

  it('FR-MOV-02: nunca incluye Z ni usa toISOString', () => {
    const start = startOfDayParam('2026-11-01')
    const end = endOfDayParam('2026-11-30')

    expect(start).not.toContain('Z')
    expect(end).not.toContain('Z')
    expect(start).not.toContain('T00:00:00.000Z')
  })

  it('FR-MOV-02: ignora valores vacíos o inválidos', () => {
    expect(startOfDayParam('')).toBeNull()
    expect(endOfDayParam('')).toBeNull()
    expect(startOfDayParam('sin-fecha')).toBeNull()
    expect(endOfDayParam('2026-13-45')).toBeNull()
  })
})
