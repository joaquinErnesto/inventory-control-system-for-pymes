import { describe, expect, it } from 'vitest'
import {
  formatCount,
  formatDaysRemaining,
  formatSignedCount,
  formatUnits,
} from './counts'

describe('formatCount', () => {
  it('FR-DASH-03: muestra el conteo real del backend', () => {
    expect(formatCount(18)).toBe('18')
    expect(formatCount(0)).toBe('0')
  })

  it('FR-DASH-03: muestra un guion cuando el conteo falta o no es válido', () => {
    expect(formatCount(null)).toBe('—')
    expect(formatCount(undefined)).toBe('—')
    expect(formatCount(Number.NaN)).toBe('—')
    expect(formatCount(Number.POSITIVE_INFINITY)).toBe('—')
  })
})

describe('formatSignedCount', () => {
  it('FR-DASH-03: antepone el signo solo a las cantidades positivas', () => {
    expect(formatSignedCount(6)).toBe('+6')
    expect(formatSignedCount(-2)).toBe('-2')
    expect(formatSignedCount(0)).toBe('0')
  })

  it('FR-DASH-03: muestra un guion cuando la cantidad falta', () => {
    expect(formatSignedCount(null)).toBe('—')
    expect(formatSignedCount(undefined)).toBe('—')
    expect(formatSignedCount(Number.NaN)).toBe('—')
  })
})

describe('formatUnits', () => {
  it('FR-DASH-03: compone la cantidad con su unidad', () => {
    expect(formatUnits(4)).toBe('4 unidades')
  })

  it('FR-DASH-03: muestra un guion cuando la cantidad falta', () => {
    expect(formatUnits(null)).toBe('—')
    expect(formatUnits(undefined)).toBe('—')
  })
})

describe('formatDaysRemaining', () => {
  it('FR-DASH-03: describe los días restantes de un lote', () => {
    expect(formatDaysRemaining(12)).toBe('12 días restantes')
    expect(formatDaysRemaining(0)).toBe('Vence hoy')
  })

  it('FR-DASH-03: muestra un guion cuando los días faltan', () => {
    expect(formatDaysRemaining(null)).toBe('—')
    expect(formatDaysRemaining(undefined)).toBe('—')
    expect(formatDaysRemaining(Number.NaN)).toBe('—')
  })
})
