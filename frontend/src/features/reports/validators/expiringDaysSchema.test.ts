import { describe, expect, it } from 'vitest'
import { expiringDaysSchema } from './expiringDaysSchema'

describe('expiringDaysSchema', () => {
  it('FR-REP-03: acepta los límites del backend', () => {
    expect(expiringDaysSchema.safeParse('1').success).toBe(true)
    expect(expiringDaysSchema.safeParse('365').success).toBe(true)
    expect(expiringDaysSchema.safeParse('30').success).toBe(true)
  })

  it('FR-REP-03: rechaza valores fuera de 1–365', () => {
    for (const value of ['0', '366', '-3']) {
      expect(expiringDaysSchema.safeParse(value).success).toBe(false)
    }
  })

  it('FR-REP-03: rechaza vacíos y decimales', () => {
    expect(expiringDaysSchema.safeParse('').success).toBe(false)
    expect(expiringDaysSchema.safeParse('7.5').success).toBe(false)
  })

  it('FR-REP-03: recorta el valor antes de validarlo', () => {
    const result = expiringDaysSchema.safeParse(' 30 ')

    expect(result.success && result.data).toBe('30')
  })
})
