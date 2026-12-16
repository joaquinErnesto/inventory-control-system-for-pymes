import { expect, type APIRequestContext } from '@playwright/test'

/**
 * API helpers for the acceptance flows. Every spec discovers the data it
 * needs from the running backend instead of hardcoding seeded IDs, so the
 * suite survives a fresh database.
 */
const API_URL = process.env.E2E_API_URL ?? 'http://localhost:8100/api/v1'

type Pagination = {
  page: number
  page_size: number
  total_items: number
  total_pages: number
  has_next: boolean
  has_previous: boolean
}

export type BatchRecord = {
  id: number
  product_id: number
  batch_number: string | null
  initial_quantity: number
  current_quantity: number
  selling_price: string
  expiration_date: string | null
}

export type ProductRecord = {
  id: number
  name: string
}

export type SupplierRecord = {
  id: number
  name: string
}

export type Page<T> = { data: T[]; pagination: Pagination }

function authHeader(token: string): Record<string, string> {
  return { Authorization: `Bearer ${token}` }
}

async function getJson<T>(
  request: APIRequestContext,
  token: string,
  path: string,
  params: Record<string, string | number | boolean> = {},
): Promise<T> {
  const response = await request.get(`${API_URL}${path}`, {
    headers: authHeader(token),
    params,
  })

  expect(response.status(), `GET ${path} should succeed`).toBe(200)

  return (await response.json()) as T
}

export function listBatches(
  request: APIRequestContext,
  token: string,
  params: Record<string, string | number | boolean> = {},
): Promise<Page<BatchRecord>> {
  return getJson<Page<BatchRecord>>(request, token, '/batches/', {
    skip: 0,
    limit: 100,
    sort: 'expiration_date',
    order: 'asc',
    has_stock: true,
    ...params,
  })
}

export async function getBatch(
  request: APIRequestContext,
  token: string,
  id: number,
): Promise<BatchRecord> {
  const body = await getJson<{ success: boolean; data: BatchRecord }>(
    request,
    token,
    `/batches/${id}`,
  )

  return body.data
}

export async function getProduct(
  request: APIRequestContext,
  token: string,
  id: number,
): Promise<ProductRecord> {
  const body = await getJson<{ success: boolean; data: ProductRecord }>(
    request,
    token,
    `/products/${id}`,
  )

  return body.data
}

export async function firstProduct(
  request: APIRequestContext,
  token: string,
): Promise<ProductRecord> {
  const page = await getJson<Page<ProductRecord>>(request, token, '/products/', {
    skip: 0,
    limit: 1,
    sort: 'name',
    order: 'asc',
  })

  expect(page.data.length, 'the database needs at least one product').toBeGreaterThan(0)

  return page.data[0]
}

export async function firstSupplier(
  request: APIRequestContext,
  token: string,
): Promise<SupplierRecord> {
  const page = await getJson<Page<SupplierRecord>>(
    request,
    token,
    '/suppliers/',
    { skip: 0, limit: 1, sort: 'name', order: 'asc' },
  )

  expect(page.data.length, 'the database needs at least one supplier').toBeGreaterThan(0)

  return page.data[0]
}

/**
 * Highest-stock sellable batch, so repeated runs do not exhaust the seed. The
 * POS lists batches by expiration, so the spec must reuse the very batch it
 * discovered: it returns the ordered page too.
 */
export async function mostStockedBatch(
  request: APIRequestContext,
  token: string,
): Promise<{ batch: BatchRecord; product: ProductRecord }> {
  const page = await listBatches(request, token, { limit: 100 })

  const withStock = page.data.filter((batch) => batch.current_quantity > 0)

  expect(withStock.length, 'the seed needs a batch with stock').toBeGreaterThan(0)

  const batch = withStock.reduce((best, candidate) =>
    candidate.current_quantity > best.current_quantity ? candidate : best,
  )
  const product = await getProduct(request, token, batch.product_id)

  return { batch, product }
}

export function batchLabel(batch: BatchRecord): string {
  return batch.batch_number ?? String(batch.id)
}

export type MovementPage = {
  data: Array<{ id: number; batch_id: number; transaction_type: string }>
  pagination: Pagination
}

export function listMovements(
  request: APIRequestContext,
  token: string,
  params: Record<string, string | number | boolean>,
): Promise<MovementPage> {
  return getJson<MovementPage>(request, token, '/inventory-transactions/', {
    skip: 0,
    limit: 20,
    sort: 'performed_at',
    order: 'desc',
    ...params,
  })
}

export type LossPage = {
  data: Array<{
    id: number
    batch_id: number
    quantity_lost: number
    reason: string
  }>
  pagination: Pagination
}

export function listLosses(
  request: APIRequestContext,
  token: string,
  params: Record<string, string | number | boolean> = {},
): Promise<LossPage> {
  return getJson<LossPage>(request, token, '/losses/', {
    skip: 0,
    limit: 20,
    sort: 'logged_at',
    order: 'desc',
    ...params,
  })
}
