import { describe, expect, it } from 'vitest'
import {
  EMPTY_MOVEMENT_FILTERS,
  buildMovementParams,
  hasActiveMovementFilters,
} from './filters'

describe('buildMovementParams', () => {
  it('FR-MOV-01: envía paginación y orden del servidor', () => {
    expect(
      buildMovementParams(EMPTY_MOVEMENT_FILTERS, 3, 'performed_at', 'desc'),
    ).toEqual({
      skip: 40,
      limit: 20,
      sort: 'performed_at',
      order: 'desc',
    })
  })

  it('FR-MOV-01: traduce todos los filtros de la barra a query params', () => {
    const params = buildMovementParams(
      {
        transactionType: 'LOSS',
        productId: '11',
        batchId: '4',
        userId: '2',
        startDate: '2026-11-01',
        endDate: '2026-11-30',
      },
      1,
      'quantity_changed',
      'asc',
    )

    expect(params).toEqual({
      skip: 0,
      limit: 20,
      sort: 'quantity_changed',
      order: 'asc',
      transaction_type: 'LOSS',
      product_id: 11,
      batch_id: 4,
      user_id: 2,
      start_date: '2026-11-01T00:00:00',
      end_date: '2026-11-30T23:59:59',
    })
  })

  it('FR-MOV-01: omite los filtros vacíos o inválidos', () => {
    const params = buildMovementParams(
      { ...EMPTY_MOVEMENT_FILTERS, productId: 'sin-id', batchId: '0' },
      1,
      'performed_at',
      'desc',
    )

    expect(Object.keys(params).sort()).toEqual([
      'limit',
      'order',
      'skip',
      'sort',
    ])
  })

  it('FR-MOV-02: los límites de fecha no llevan zona horaria', () => {
    const params = buildMovementParams(
      { ...EMPTY_MOVEMENT_FILTERS, startDate: '2026-01-05' },
      1,
      'performed_at',
      'desc',
    )

    expect(params.start_date).toBe('2026-01-05T00:00:00')
    expect(params.start_date).not.toContain('Z')
  })
})

describe('hasActiveMovementFilters', () => {
  it('FR-MOV-01: detecta si hay algún filtro aplicado', () => {
    expect(hasActiveMovementFilters(EMPTY_MOVEMENT_FILTERS)).toBe(false)
    expect(
      hasActiveMovementFilters({
        ...EMPTY_MOVEMENT_FILTERS,
        transactionType: 'IN',
      }),
    ).toBe(true)
    expect(
      hasActiveMovementFilters({ ...EMPTY_MOVEMENT_FILTERS, startDate: '2026-01-01' }),
    ).toBe(true)
  })
})
