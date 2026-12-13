import { describe, expect, it } from 'vitest'
import { queryKeys, type MovementListParams, type SortedListParams } from './queryKeys'

const sources = import.meta.glob('/src/**/*.{ts,tsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

const listParams: SortedListParams = {
  skip: 0,
  limit: 20,
  sort: 'name',
  order: 'asc',
}

const INLINE_QUERY_KEY =
  /(?:queryKey\s*:\s*\[|(?:setQueryData|getQueryData|removeQueries|resetQueries|invalidateQueries|fetchQuery)\s*[:(]\s*\[)/

describe('queryKeys', () => {
  it('FR-DATA-03: las claves de lista incluyen skip, limit, sort y order', () => {
    expect(queryKeys.products.list(listParams)).toEqual(['products', 'list', listParams])

    for (const resource of [
      queryKeys.batches,
      queryKeys.sales,
      queryKeys.losses,
      queryKeys.categories,
      queryKeys.suppliers,
      queryKeys.customers,
      queryKeys.users,
    ]) {
      expect(resource.list(listParams)).toEqual([resource.all[0], 'list', listParams])
    }
  })

  it('FR-DATA-03: cambiar cualquier parámetro produce una clave distinta', () => {
    const variations: SortedListParams[] = [
      { ...listParams, skip: 20 },
      { ...listParams, limit: 50 },
      { ...listParams, sort: 'created_at' },
      { ...listParams, order: 'desc' },
    ]

    const base = JSON.stringify(queryKeys.products.list(listParams))

    for (const variation of variations) {
      expect(JSON.stringify(queryKeys.products.list(variation))).not.toBe(base)
    }
  })

  it('FR-DATA-03: la búsqueda incluye el término y la paginación', () => {
    const params = { q: 'arroz', skip: 0, limit: 50 }

    expect(queryKeys.products.search(params)).toEqual(['products', 'search', params])
    expect(queryKeys.suppliers.search(params)).toEqual(['suppliers', 'search', params])
    expect(queryKeys.customers.search(params)).toEqual(['customers', 'search', params])
  })

  it('FR-DATA-03: los filtros de movimientos forman parte de la clave', () => {
    const base: MovementListParams = {
      ...listParams,
      sort: 'performed_at',
      order: 'desc',
    }
    const filters: Array<Partial<MovementListParams>> = [
      { product_id: 7 },
      { batch_id: 3 },
      { user_id: 2 },
      { transaction_type: 'IN' },
      { sale_id: 11 },
      { loss_id: 5 },
      { start_date: '2026-01-01T00:00:00' },
      { end_date: '2026-01-31T23:59:59' },
    ]

    const baseKey = JSON.stringify(queryKeys.movements.list(base))

    for (const filter of filters) {
      const key = queryKeys.movements.list({ ...base, ...filter })

      expect(key[2]).toEqual({ ...base, ...filter })
      expect(JSON.stringify(key)).not.toBe(baseKey)
    }
  })

  it('FR-DATA-03: detalles y reportes incluyen sus identificadores y parámetros', () => {
    expect(queryKeys.products.detail(4)).toEqual(['products', 'detail', 4])
    expect(queryKeys.products.detail(4)).not.toEqual(queryKeys.products.detail(5))

    expect(queryKeys.reports.expiringSoon(30)).toEqual(['reports', 'expiring-soon', 30])
    expect(queryKeys.reports.expiringSoon(30)).not.toEqual(
      queryKeys.reports.expiringSoon(7),
    )
    expect(queryKeys.reports.batchAudit(9)).toEqual(['reports', 'batch-audit', 9])

    const performance = {
      start_date: '2026-01-01T00:00:00',
      end_date: '2026-01-31T23:59:59',
      customer_id: 12,
    }

    expect(queryKeys.reports.salesPerformance(performance)).toEqual([
      'reports',
      'sales-performance',
      performance,
    ])
  })

  it('FR-DATA-03: todas las claves cuelgan del prefijo del recurso', () => {
    expect(queryKeys.auth.session()).toEqual(['auth', 'session'])
    expect(queryKeys.products.all).toEqual(['products'])
    expect(queryKeys.movements.summary()).toEqual(['movements', 'summary'])
    expect(queryKeys.movements.todayActivity(listParams)).toEqual([
      'movements',
      'today-activity',
      listParams,
    ])
    expect(queryKeys.movements.summary().slice(0, 1)).toEqual(queryKeys.movements.all)
    expect(queryKeys.reports.lowStock().slice(0, 1)).toEqual(queryKeys.reports.all)
  })

  it('FR-DATA-03: ninguna consulta declara una clave literal fuera de queryKeys', () => {
    const offenders = Object.entries(sources)
      .filter(
        ([path]) => !path.includes('.test.') && path !== '/src/shared/api/queryKeys.ts',
      )
      .filter(([, source]) => INLINE_QUERY_KEY.test(source))
      .map(([path]) => path)

    expect(offenders).toEqual([])
  })
})
