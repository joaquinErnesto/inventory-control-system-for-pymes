import { describe, expect, it } from 'vitest'
import type { ApiListResponse } from '../../shared/types/api'
import { mapMovements, mapTransactionSummary, transactionTypeLabel } from './mappers'
import type { InventoryTransactionDto, TransactionSummaryDto } from './types'

function transaction(
  overrides: Partial<InventoryTransactionDto> = {},
): InventoryTransactionDto {
  return {
    id: 1,
    product_id: 11,
    batch_id: 4,
    user_id: 2,
    quantity_changed: -3,
    transaction_type: 'OUT',
    sale_id: 9,
    loss_id: null,
    notes: '  Despacho mostrador  ',
    performed_at: '2026-11-22T10:36:00',
    ...overrides,
  }
}

function response(
  data: InventoryTransactionDto[],
): ApiListResponse<InventoryTransactionDto> {
  return {
    success: true,
    data,
    pagination: {
      page: 1,
      page_size: 20,
      total_items: data.length,
      total_pages: 1,
      has_next: false,
      has_previous: false,
    },
  }
}

const names = {
  productNames: new Map([[11, 'Leche entera 1L']]),
  batchNumbers: new Map([[4, 'B-LEC-001']]),
  userNames: new Map([[2, 'vendedor']]),
}

describe('mapMovements', () => {
  it('FR-MOV-03: resuelve producto, lote y usuario por catálogo', () => {
    const page = mapMovements(response([transaction()]), names)
    const [row] = page.items

    expect(row.productName).toBe('Leche entera 1L')
    expect(row.batchLabel).toBe('B-LEC-001')
    expect(row.userName).toBe('vendedor')
  })

  it('FR-MOV-03: muestra — cuando el catálogo no trae el nombre', () => {
    const page = mapMovements(
      response([
        transaction({ product_id: 999, batch_id: 998, user_id: 997 }),
      ]),
      names,
    )
    const [row] = page.items

    expect(row.productName).toBeNull()
    expect(row.batchLabel).toBeNull()
    expect(row.userName).toBeNull()
  })

  it('FR-MOV-02: formatea la fecha de ejecución en locale es', () => {
    const page = mapMovements(response([transaction()]), names)

    expect(page.items[0].performedAt).toBe('22 nov 2026, 10:36')
  })

  it('FR-MOV-01: traduce el tipo y firma la cantidad', () => {
    const page = mapMovements(
      response([
        transaction({ id: 1, transaction_type: 'IN', quantity_changed: 10 }),
        transaction({ id: 2, transaction_type: 'LOSS', quantity_changed: -1 }),
        transaction({ id: 3, transaction_type: 'ADJUSTMENT', quantity_changed: 0 }),
      ]),
      names,
    )

    expect(page.items.map((row) => row.typeLabel)).toEqual([
      'Entrada',
      'Pérdida',
      'Ajuste',
    ])
    expect(page.items.map((row) => row.quantityLabel)).toEqual([
      '+10',
      '-1',
      '0',
    ])
  })

  it('FR-MOV-03: normaliza notas vacías a null', () => {
    const page = mapMovements(
      response([transaction({ notes: '   ' }), transaction({ id: 2, notes: null })]),
      names,
    )

    expect(page.items[0].notes).toBeNull()
    expect(page.items[1].notes).toBeNull()
  })

  it('FR-MOV-01: conserva la paginación real del backend', () => {
    const page = mapMovements(
      {
        ...response([transaction()]),
        pagination: {
          page: 2,
          page_size: 20,
          total_items: 45,
          total_pages: 3,
          has_next: true,
          has_previous: true,
        },
      },
      names,
    )

    expect(page.pagination).toEqual({
      page: 2,
      pageSize: 20,
      totalItems: 45,
      totalPages: 3,
      hasNext: true,
      hasPrevious: true,
    })
  })
})

describe('transactionTypeLabel', () => {
  it('FR-MOV-01: traduce solo los valores del enum', () => {
    expect(transactionTypeLabel('IN')).toBe('Entrada')
    expect(transactionTypeLabel('UNKNOWN')).toBe('—')
  })
})

describe('mapTransactionSummary', () => {
  it('FR-MOV-04: conserva los conteos reales del backend', () => {
    const summary: TransactionSummaryDto = {
      total_transactions: 92,
      incoming_transactions: 31,
      outgoing_transactions: 47,
      loss_transactions: 9,
      adjustment_transactions: 5,
    }

    expect(mapTransactionSummary({ success: true, data: summary })).toEqual({
      total: 92,
      incoming: 31,
      outgoing: 47,
      losses: 9,
      adjustments: 5,
    })
  })
})
