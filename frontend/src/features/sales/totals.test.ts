import { describe, expect, it } from 'vitest'
import { calculateCartTotals } from './totals'
import type { PosCartLine } from './types'

function line(overrides: Partial<PosCartLine> = {}): PosCartLine {
  return {
    batchId: 31,
    productId: 11,
    productName: 'Leche entera 1L',
    batchNumber: 'B-LEC-001',
    unitPrice: '250.00',
    availableQuantity: 5,
    quantity: 1,
    ...overrides,
  }
}

describe('calculateCartTotals', () => {
  it('FR-SALES-03: calcula el subtotal de cada lote con decimal.js', () => {
    const totals = calculateCartTotals([line({ unitPrice: '0.10', quantity: 3 })])

    expect(totals.subtotalsByBatch[31]).toBe('0.30')
    expect(totals.total).toBe('0.30')
  })

  it('FR-SALES-03: suma varios lotes sin errores de coma flotante', () => {
    const totals = calculateCartTotals([
      line({ batchId: 31, unitPrice: '0.10', quantity: 3 }),
      line({ batchId: 32, unitPrice: '0.20', quantity: 1 }),
      line({ batchId: 33, unitPrice: '12845.00', quantity: 2 }),
    ])

    expect(totals.subtotalsByBatch).toEqual({
      31: '0.30',
      32: '0.20',
      33: '25690.00',
    })
    expect(totals.total).toBe('25690.50')
  })

  it('FR-SALES-03: una venta vacía tiene total cero', () => {
    expect(calculateCartTotals([])).toEqual({
      subtotalsByBatch: {},
      total: '0.00',
    })
  })
})
