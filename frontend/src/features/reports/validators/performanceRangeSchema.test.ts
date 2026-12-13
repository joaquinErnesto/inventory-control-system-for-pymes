import { describe, expect, it } from 'vitest'
import { performanceRangeSchema } from './performanceRangeSchema'

function errorFor(values: Record<string, string>, field: string) {
  const result = performanceRangeSchema.safeParse(values)

  if (result.success) {
    return null
  }

  return (
    result.error.issues.find((issue) => issue.path[0] === field)?.message ?? null
  )
}

describe('performanceRangeSchema', () => {
  it('FR-REP-04: acepta un rango válido', () => {
    expect(
      performanceRangeSchema.safeParse({
        start_date: '2026-11-01',
        end_date: '2026-11-30',
      }).success,
    ).toBe(true)
  })

  it('FR-REP-04: exige ambas fechas', () => {
    expect(
      errorFor({ start_date: '', end_date: '2026-11-30' }, 'start_date'),
    ).toBe('Selecciona la fecha inicial.')

    expect(
      errorFor({ start_date: '2026-11-01', end_date: '' }, 'end_date'),
    ).toBe('Selecciona la fecha final.')
  })

  it('FR-REP-04: rechaza un rango invertido en la fecha final', () => {
    expect(
      errorFor(
        { start_date: '2026-11-30', end_date: '2026-11-01' },
        'end_date',
      ),
    ).toBe('La fecha final no puede ser anterior a la inicial.')
  })

  it('FR-REP-04: acepta el mismo día en ambos extremos', () => {
    expect(
      performanceRangeSchema.safeParse({
        start_date: '2026-11-15',
        end_date: '2026-11-15',
      }).success,
    ).toBe(true)
  })
})
