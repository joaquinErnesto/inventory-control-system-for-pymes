import { describe, expect, it } from 'vitest'
import {
  EMPTY_LOSS_FILTERS,
  buildLossParams,
  hasActiveLossFilters,
} from './filters'

describe('buildLossParams', () => {
  it('FR-LOSS-01: envía paginación y orden del servidor', () => {
    expect(buildLossParams(EMPTY_LOSS_FILTERS, 2, 'logged_at', 'desc')).toEqual({
      skip: 20,
      limit: 20,
      sort: 'logged_at',
      order: 'desc',
    })
  })

  it('B5: traduce todos los filtros de pérdidas a query params', () => {
    const params = buildLossParams(
      {
        productId: '11',
        reason: 'Expired',
        userId: '2',
        startDate: '2026-11-01',
        endDate: '2026-11-30',
      },
      1,
      'quantity_lost',
      'asc',
    )

    expect(params).toEqual({
      skip: 0,
      limit: 20,
      sort: 'quantity_lost',
      order: 'asc',
      product_id: 11,
      reason: 'Expired',
      user_id: 2,
      start_date: '2026-11-01T00:00:00',
      end_date: '2026-11-30T23:59:59',
    })
  })

  it('B5: omite los filtros vacíos o inválidos', () => {
    const params = buildLossParams(
      { ...EMPTY_LOSS_FILTERS, productId: 'sin-id', userId: '0' },
      1,
      'logged_at',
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
    const params = buildLossParams(
      { ...EMPTY_LOSS_FILTERS, startDate: '2026-01-05' },
      1,
      'logged_at',
      'desc',
    )

    expect(params.start_date).toBe('2026-01-05T00:00:00')
    expect(params.start_date).not.toContain('Z')
  })
})

describe('hasActiveLossFilters', () => {
  it('B5: detecta si hay algún filtro aplicado', () => {
    expect(hasActiveLossFilters(EMPTY_LOSS_FILTERS)).toBe(false)
    expect(
      hasActiveLossFilters({ ...EMPTY_LOSS_FILTERS, reason: 'Damaged' }),
    ).toBe(true)
    expect(
      hasActiveLossFilters({ ...EMPTY_LOSS_FILTERS, endDate: '2026-01-01' }),
    ).toBe(true)
  })
})
