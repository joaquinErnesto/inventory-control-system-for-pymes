import { describe, expect, it } from 'vitest'
import { mapCartToSalePayload } from './salePayload'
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

describe('mapCartToSalePayload', () => {
  it('FR-SALES-04: envía solo producto, cantidad y precio del lote', () => {
    const payload = mapCartToSalePayload(
      [
        line({ quantity: 2, unitPrice: '250.00' }),
        line({ batchId: 32, productId: 12, unitPrice: '19.99' }),
      ],
      { paymentMethod: 'Card', paymentStatus: 'Paid' },
    )

    expect(payload).toEqual({
      customer_id: null,
      payment_method: 'Card',
      payment_status: 'Paid',
      items: [
        { product_id: 11, quantity_sold: 2, unit_price: '250.00' },
        { product_id: 12, quantity_sold: 1, unit_price: '19.99' },
      ],
    })
  })

  it('FR-SALES-04: no agrega descuentos, impuestos ni pagos mixtos', () => {
    const payload = mapCartToSalePayload([line()], {
      paymentMethod: 'Cash',
      paymentStatus: 'Pending',
    })

    expect(Object.keys(payload).sort()).toEqual([
      'customer_id',
      'items',
      'payment_method',
      'payment_status',
    ])
    expect(Object.keys(payload.items[0]).sort()).toEqual([
      'product_id',
      'quantity_sold',
      'unit_price',
    ])
  })

  it('FR-SALES-04: conserva el cliente cuando el flujo lo selecciona', () => {
    const payload = mapCartToSalePayload([line()], {
      customerId: 7,
      paymentMethod: 'Transfer',
      paymentStatus: 'Paid',
    })

    expect(payload.customer_id).toBe(7)
  })
})
