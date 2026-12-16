import { describe, expect, it } from 'vitest'
import {
  EMPTY_SALE_FILTERS,
  buildSaleParams,
  hasActiveSaleFilters,
} from './filters'

describe('buildSaleParams', () => {
  it('FR-SALES-08: envía paginación y orden del servidor', () => {
    expect(buildSaleParams(EMPTY_SALE_FILTERS, 3, 'sold_at', 'desc')).toEqual({
      skip: 40,
      limit: 20,
      sort: 'sold_at',
      order: 'desc',
    })
  })

  it('B5: traduce todos los filtros de ventas a query params', () => {
    const params = buildSaleParams(
      {
        customerId: '7',
        paymentMethod: 'Card',
        paymentStatus: 'Paid',
        startDate: '2026-11-01',
        endDate: '2026-11-30',
      },
      2,
      'total_amount',
      'asc',
    )

    expect(params).toEqual({
      skip: 20,
      limit: 20,
      sort: 'total_amount',
      order: 'asc',
      customer_id: 7,
      payment_method: 'Card',
      payment_status: 'Paid',
      start_date: '2026-11-01T00:00:00',
      end_date: '2026-11-30T23:59:59',
    })
  })

  it('B5: omite los filtros vacíos o inválidos', () => {
    const params = buildSaleParams(
      { ...EMPTY_SALE_FILTERS, customerId: 'sin-id' },
      1,
      'sold_at',
      'desc',
    )

    expect(Object.keys(params).sort()).toEqual([
      'limit',
      'order',
      'skip',
      'sort',
    ])
  })

  it('B5: los límites de fecha no llevan zona horaria', () => {
    const params = buildSaleParams(
      { ...EMPTY_SALE_FILTERS, startDate: '2026-01-05' },
      1,
      'sold_at',
      'desc',
    )

    expect(params.start_date).toBe('2026-01-05T00:00:00')
    expect(params.start_date).not.toContain('Z')
  })
})

describe('hasActiveSaleFilters', () => {
  it('B5: detecta si hay algún filtro aplicado', () => {
    expect(hasActiveSaleFilters(EMPTY_SALE_FILTERS)).toBe(false)
    expect(
      hasActiveSaleFilters({ ...EMPTY_SALE_FILTERS, paymentMethod: 'Cash' }),
    ).toBe(true)
    expect(
      hasActiveSaleFilters({ ...EMPTY_SALE_FILTERS, startDate: '2026-01-01' }),
    ).toBe(true)
  })
})
