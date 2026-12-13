import { describe, expect, it } from 'vitest'
import { lossSchema } from './lossSchema'

const VALID = {
  batch_id: '31',
  quantity_lost: '5',
  reason: 'Expired',
  notes: '',
}

function errorFor(values: Record<string, string>, field: string) {
  const result = lossSchema.safeParse(values)

  if (result.success) {
    return null
  }

  return (
    result.error.issues.find((issue) => issue.path[0] === field)?.message ?? null
  )
}

describe('lossSchema', () => {
  it('FR-LOSS-02: acepta el contrato válido', () => {
    expect(lossSchema.safeParse(VALID).success).toBe(true)
  })

  it('FR-LOSS-02: exige un lote seleccionado', () => {
    expect(errorFor({ ...VALID, batch_id: '' }, 'batch_id')).toBe(
      'Selecciona un lote.',
    )
  })

  it('FR-LOSS-04: exige una cantidad entera mayor que cero', () => {
    expect(errorFor({ ...VALID, quantity_lost: '' }, 'quantity_lost')).toBe(
      'Ingresa la cantidad perdida.',
    )
    expect(errorFor({ ...VALID, quantity_lost: '0' }, 'quantity_lost')).toBe(
      'La cantidad debe ser mayor que 0.',
    )
    expect(errorFor({ ...VALID, quantity_lost: '-2' }, 'quantity_lost')).toBe(
      'La cantidad debe ser un número entero.',
    )
    expect(errorFor({ ...VALID, quantity_lost: '1.5' }, 'quantity_lost')).toBe(
      'La cantidad debe ser un número entero.',
    )
  })

  it('FR-LOSS-03: solo acepta los cuatro motivos del backend', () => {
    expect(errorFor({ ...VALID, reason: '' }, 'reason')).toBe(
      'Selecciona el motivo.',
    )
    expect(errorFor({ ...VALID, reason: 'Lost' }, 'reason')).toBe(
      'Selecciona un motivo válido.',
    )

    for (const reason of ['Expired', 'Damaged', 'Theft', 'Other']) {
      expect(lossSchema.safeParse({ ...VALID, reason }).success).toBe(true)
    }
  })

  it('FR-LOSS-02: limita las notas a 500 caracteres', () => {
    expect(
      errorFor({ ...VALID, notes: 'a'.repeat(501) }, 'notes'),
    ).toBe('Las notas no pueden superar los 500 caracteres.')

    expect(
      lossSchema.safeParse({ ...VALID, notes: 'a'.repeat(500) }).success,
    ).toBe(true)
  })

  it('FR-LOSS-02: recorta las notas antes de enviarlas', () => {
    const result = lossSchema.safeParse({ ...VALID, notes: '  dañado  ' })

    expect(result.success && result.data.notes).toBe('dañado')
  })
})
