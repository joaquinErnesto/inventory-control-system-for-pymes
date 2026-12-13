import { describe, expect, it } from 'vitest'
import { receiveBatchSchema } from './receiveBatchSchema'

const validValues = {
  product_id: '11',
  supplier_id: '',
  batch_number: 'B-LEC-002',
  initial_quantity: '60',
  cost_price: '180.00',
  selling_price: '250.00',
  expiration_date: '2026-12-18',
  notes: '',
}

function firstError(values: Record<string, string>): string | undefined {
  const result = receiveBatchSchema.safeParse(values)

  return result.success ? undefined : result.error.issues[0]?.message
}

describe('receiveBatchSchema', () => {
  it('FR-INV-03: acepta el contrato mínimo con proveedor y vencimiento opcionales', () => {
    const result = receiveBatchSchema.safeParse({
      ...validValues,
      batch_number: '',
      expiration_date: '',
    })

    expect(result.success).toBe(true)
  })

  it('FR-INV-03: exige un producto seleccionado', () => {
    expect(firstError({ ...validValues, product_id: '' })).toBe(
      'Selecciona un producto.',
    )
    expect(firstError({ ...validValues, product_id: 'abc' })).toBe(
      'Selecciona un producto.',
    )
  })

  it('FR-INV-03: la cantidad inicial es un entero mayor que 0', () => {
    expect(firstError({ ...validValues, initial_quantity: '' })).toBe(
      'Ingresa la cantidad inicial.',
    )
    expect(firstError({ ...validValues, initial_quantity: '1.5' })).toBe(
      'La cantidad debe ser un número entero.',
    )
    expect(firstError({ ...validValues, initial_quantity: '0' })).toBe(
      'La cantidad debe ser mayor que 0.',
    )
    expect(
      receiveBatchSchema.safeParse({
        ...validValues,
        initial_quantity: '1',
      }).success,
    ).toBe(true)
  })

  it('FR-INV-03: los precios admiten hasta 2 decimales y deben ser mayores que 0', () => {
    expect(firstError({ ...validValues, cost_price: '0' })).toBe(
      'El importe debe ser mayor que 0.',
    )
    expect(firstError({ ...validValues, cost_price: '180.123' })).toBe(
      'Usa un número con hasta 2 decimales.',
    )
    expect(firstError({ ...validValues, selling_price: '' })).toBe(
      'Ingresa el precio de venta.',
    )

    const result = receiveBatchSchema.safeParse({
      ...validValues,
      cost_price: '180,50',
    })

    expect(result.success && result.data.cost_price).toBe('180.50')
  })

  it('FR-INV-03: limita el número de lote a 50 caracteres', () => {
    expect(firstError({ ...validValues, batch_number: 'x'.repeat(51) })).toBe(
      'El número de lote no puede superar los 50 caracteres.',
    )
  })

  it('FR-INV-03: rechaza un proveedor que no es un id numérico', () => {
    expect(firstError({ ...validValues, supplier_id: 'abc' })).toBe(
      'Selecciona un proveedor válido.',
    )
  })
})
