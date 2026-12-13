import { describe, expect, it } from 'vitest'
import { formatMoney } from './money'

describe('formatMoney', () => {
  it('FR-DASH-01: formatea un monto decimal con dos decimales en es', () => {
    const formatted = formatMoney('12845.00')

    expect(formatted).toContain('12.845,00')
    expect(formatted).toContain('CUP')
  })

  it('FR-DASH-01: conserva los centavos exactos del string del backend', () => {
    expect(formatMoney('642.25')).toContain('642,25')
  })

  it('FR-DASH-01: muestra un guion cuando no hay monto', () => {
    expect(formatMoney(null)).toBe('—')
    expect(formatMoney(undefined)).toBe('—')
    expect(formatMoney('')).toBe('—')
  })

  it('FR-DASH-01: muestra un guion cuando el monto no es válido', () => {
    expect(formatMoney('no-es-un-monto')).toBe('—')
  })
})
