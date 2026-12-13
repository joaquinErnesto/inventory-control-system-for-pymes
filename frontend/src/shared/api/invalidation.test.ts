import { QueryClient } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import { invalidationTable, invalidateForMutation } from './invalidation'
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

const movementParams: MovementListParams = {
  ...listParams,
  sort: 'performed_at',
  order: 'desc',
}

const seededKeys = {
  products: queryKeys.products.list(listParams),
  batches: queryKeys.batches.list(listParams),
  sales: queryKeys.sales.list(listParams),
  losses: queryKeys.losses.list(listParams),
  movements: queryKeys.movements.list(movementParams),
  reports: queryKeys.reports.lowStock(),
  categories: queryKeys.categories.list(listParams),
  suppliers: queryKeys.suppliers.list(listParams),
  customers: queryKeys.customers.list(listParams),
  users: queryKeys.users.list(listParams),
}

function seedQueryClient(): QueryClient {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  for (const key of Object.values(seededKeys)) {
    queryClient.setQueryData(key, { seeded: true })
  }

  return queryClient
}

function invalidatedResources(queryClient: QueryClient): string[] {
  return Object.entries(seededKeys)
    .filter(([, key]) => queryClient.getQueryState(key)?.isInvalidated)
    .map(([resource]) => resource)
}

describe('invalidationTable', () => {
  it('FR-DATA-04: crear o editar un producto invalida productos y reportes', async () => {
    const queryClient = seedQueryClient()

    await invalidateForMutation(queryClient, 'product')

    expect(invalidatedResources(queryClient).sort()).toEqual(['products', 'reports'])
  })

  it('FR-DATA-04: una categoría invalida categorías y productos', async () => {
    const queryClient = seedQueryClient()

    await invalidateForMutation(queryClient, 'category')

    expect(invalidatedResources(queryClient).sort()).toEqual(['categories', 'products'])
  })

  it('FR-DATA-04: un proveedor invalida proveedores y lotes', async () => {
    const queryClient = seedQueryClient()

    await invalidateForMutation(queryClient, 'supplier')

    expect(invalidatedResources(queryClient).sort()).toEqual(['batches', 'suppliers'])
  })

  it('FR-DATA-04: un cliente invalida clientes, ventas y reportes', async () => {
    const queryClient = seedQueryClient()

    await invalidateForMutation(queryClient, 'customer')

    expect(invalidatedResources(queryClient).sort()).toEqual([
      'customers',
      'reports',
      'sales',
    ])
  })

  it('FR-INV-05: recibir un lote invalida lotes, productos, movimientos y reportes', async () => {
    const queryClient = seedQueryClient()

    await invalidateForMutation(queryClient, 'batch')

    expect(invalidatedResources(queryClient).sort()).toEqual([
      'batches',
      'movements',
      'products',
      'reports',
    ])
  })

  it('FR-SALES-05: confirmar una venta invalida ventas, lotes, movimientos, productos y reportes', async () => {
    const queryClient = seedQueryClient()

    await invalidateForMutation(queryClient, 'sale')

    expect(invalidatedResources(queryClient).sort()).toEqual([
      'batches',
      'movements',
      'products',
      'reports',
      'sales',
    ])
  })

  it('FR-DATA-04: una pérdida invalida pérdidas, lotes, productos, movimientos y reportes', async () => {
    const queryClient = seedQueryClient()

    await invalidateForMutation(queryClient, 'loss')

    expect(invalidatedResources(queryClient).sort()).toEqual([
      'batches',
      'losses',
      'movements',
      'products',
      'reports',
    ])
  })

  it('FR-DATA-04: un usuario invalida usuarios, movimientos y ventas', async () => {
    const queryClient = seedQueryClient()

    await invalidateForMutation(queryClient, 'user')

    expect(invalidatedResources(queryClient).sort()).toEqual([
      'movements',
      'sales',
      'users',
    ])
  })

  it('FR-DATA-04: las queries no afectadas permanecen vigentes', async () => {
    const queryClient = seedQueryClient()

    await invalidateForMutation(queryClient, 'sale')

    expect(queryClient.getQueryState(seededKeys.categories)?.isInvalidated).toBe(false)
    expect(queryClient.getQueryState(seededKeys.suppliers)?.isInvalidated).toBe(false)
    expect(queryClient.getQueryState(seededKeys.customers)?.isInvalidated).toBe(false)
    expect(queryClient.getQueryState(seededKeys.users)?.isInvalidated).toBe(false)
  })

  it('FR-DATA-04: cada mutación declara sus prefijos en la tabla', () => {
    expect(invalidationTable.product).toEqual([['products'], ['reports']])
    expect(invalidationTable.category).toEqual([['categories'], ['products']])
    expect(invalidationTable.supplier).toEqual([['suppliers'], ['batches']])
    expect(invalidationTable.customer).toEqual([
      ['customers'],
      ['sales'],
      ['reports'],
    ])
    expect(invalidationTable.batch).toEqual([
      ['batches'],
      ['products'],
      ['movements'],
      ['reports'],
    ])
    expect(invalidationTable.sale).toEqual([
      ['sales'],
      ['batches'],
      ['products'],
      ['movements'],
      ['reports'],
    ])
    expect(invalidationTable.loss).toEqual([
      ['losses'],
      ['batches'],
      ['products'],
      ['movements'],
      ['reports'],
    ])
    expect(invalidationTable.user).toEqual([['users'], ['movements'], ['sales']])
  })

  it('FR-DATA-04: solo la tabla central invalida queries', () => {
    const offenders = Object.entries(sources)
      .filter(
        ([path]) => !path.includes('.test.') && path !== '/src/shared/api/invalidation.ts',
      )
      .filter(([, source]) => /invalidateQueries\s*\(/.test(source))
      .map(([path]) => path)

    expect(offenders).toEqual([])
  })
})
