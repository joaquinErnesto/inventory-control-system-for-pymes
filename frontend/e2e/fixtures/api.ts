import { expect, type APIRequestContext } from '@playwright/test'

const API_URL = process.env.E2E_API_URL ?? 'http://localhost:8100/api/v1'

export type Credentials = {
  username: string
  password: string
}

export type CategoryRecord = {
  id: number
  name: string
}

export type SupplierRecord = {
  id: number
  name: string
}

export type SupplierPayload = {
  name: string
  contact_person: string | null
  phone: string | null
  email: string | null
  address: string | null
  is_active: boolean
}

export type CustomerRecord = {
  id: number
  name: string
}

export type CustomerPayload = {
  name: string
  identification_number: string | null
  phone: string | null
  email: string | null
  address: string | null
}

export type ProductRecord = {
  id: number
  name: string
}

export type ProductPayload = {
  category_id: number
  name: string
  description: string | null
  sku_or_barcode: string | null
  unit_of_measure: 'Units' | 'Kilograms' | 'Liters' | 'Boxes' | 'Pack'
  base_price: string
  min_stock_threshold: number
  is_active: boolean
}

// Seeded by `backend/scripts/seeders/user_seeder.py` on the test database.
export const ADMIN: Credentials = {
  username: 'admin_user2',
  password: 'admin1234',
}

export const EMPLOYEE: Credentials = {
  username: 'employee2',
  password: 'employee1234',
}

function authHeader(token: string): Record<string, string> {
  return { Authorization: `Bearer ${token}` }
}

export async function apiLogin(
  request: APIRequestContext,
  credentials: Credentials,
): Promise<string> {
  const response = await request.post(`${API_URL}/token`, {
    form: {
      username: credentials.username,
      password: credentials.password,
    },
  })

  expect(response.status(), 'POST /token should succeed').toBe(200)

  const body = (await response.json()) as { access_token: string }

  return body.access_token
}

export async function createCategory(
  request: APIRequestContext,
  token: string,
  name: string,
): Promise<CategoryRecord> {
  const response = await request.post(`${API_URL}/categories/`, {
    headers: authHeader(token),
    data: { name, description: null },
  })

  expect(response.status(), 'POST /categories should succeed').toBe(201)

  const body = (await response.json()) as { data: CategoryRecord }

  return body.data
}

export async function deleteCategory(
  request: APIRequestContext,
  token: string,
  categoryId: number,
): Promise<void> {
  await request.delete(`${API_URL}/categories/${categoryId}`, {
    headers: authHeader(token),
  })
}

export async function createProduct(
  request: APIRequestContext,
  token: string,
  payload: ProductPayload,
): Promise<ProductRecord> {
  const response = await request.post(`${API_URL}/products/`, {
    headers: authHeader(token),
    data: payload,
  })

  expect(response.status(), 'POST /products should succeed').toBe(201)

  const body = (await response.json()) as { data: ProductRecord }

  return body.data
}

export async function deleteProduct(
  request: APIRequestContext,
  token: string,
  productId: number,
): Promise<void> {
  await request.delete(`${API_URL}/products/${productId}`, {
    headers: authHeader(token),
  })
}

export async function createSupplier(
  request: APIRequestContext,
  token: string,
  payload: SupplierPayload,
): Promise<SupplierRecord> {
  const response = await request.post(`${API_URL}/suppliers/`, {
    headers: authHeader(token),
    data: payload,
  })

  expect(response.status(), 'POST /suppliers should succeed').toBe(201)

  const body = (await response.json()) as { data: SupplierRecord }

  return body.data
}

export async function deleteSupplier(
  request: APIRequestContext,
  token: string,
  supplierId: number,
): Promise<void> {
  await request.delete(`${API_URL}/suppliers/${supplierId}`, {
    headers: authHeader(token),
  })
}

export async function searchSuppliersByName(
  request: APIRequestContext,
  token: string,
  q: string,
): Promise<SupplierRecord[]> {
  const response = await request.get(`${API_URL}/suppliers/search/`, {
    headers: authHeader(token),
    params: { q, skip: 0, limit: 100 },
  })

  expect(
    response.status(),
    'GET /suppliers/search/ should succeed',
  ).toBe(200)

  const body = (await response.json()) as { data: SupplierRecord[] }

  return body.data
}

export async function createCustomer(
  request: APIRequestContext,
  token: string,
  payload: CustomerPayload,
): Promise<CustomerRecord> {
  const response = await request.post(`${API_URL}/customers/`, {
    headers: authHeader(token),
    data: payload,
  })

  expect(response.status(), 'POST /customers should succeed').toBe(201)

  const body = (await response.json()) as { data: CustomerRecord }

  return body.data
}

export async function deleteCustomer(
  request: APIRequestContext,
  token: string,
  customerId: number,
): Promise<void> {
  await request.delete(`${API_URL}/customers/${customerId}`, {
    headers: authHeader(token),
  })
}

export async function searchCustomersByName(
  request: APIRequestContext,
  token: string,
  q: string,
): Promise<CustomerRecord[]> {
  const response = await request.get(`${API_URL}/customers/search/`, {
    headers: authHeader(token),
    params: { q, skip: 0, limit: 50 },
  })

  expect(
    response.status(),
    'GET /customers/search/ should succeed',
  ).toBe(200)

  const body = (await response.json()) as { data: CustomerRecord[] }

  return body.data
}

export type TransactionSummaryRecord = {
  total_transactions: number
  incoming_transactions: number
  outgoing_transactions: number
  loss_transactions: number
  adjustment_transactions: number
}

export type TransactionRecord = {
  id: number
  user_id: number
  transaction_type: string
}

export type TransactionPage = {
  data: TransactionRecord[]
  pagination: {
    page: number
    page_size: number
    total_items: number
    total_pages: number
    has_next: boolean
    has_previous: boolean
  }
}

export async function getTransactionSummary(
  request: APIRequestContext,
  token: string,
): Promise<TransactionSummaryRecord> {
  const response = await request.get(
    `${API_URL}/inventory-transactions/summary/overview`,
    { headers: authHeader(token) },
  )

  expect(
    response.status(),
    'GET /inventory-transactions/summary/overview should succeed',
  ).toBe(200)

  const body = (await response.json()) as {
    data: TransactionSummaryRecord
  }

  return body.data
}

/**
 * Mirrors the list call the movements page performs. The backend applies the
 * role scope, so the employee token only returns that employee's rows.
 */
export async function listTransactions(
  request: APIRequestContext,
  token: string,
  params: Record<string, string | number> = {},
): Promise<TransactionPage> {
  const response = await request.get(`${API_URL}/inventory-transactions/`, {
    headers: authHeader(token),
    params,
  })

  expect(response.status(), 'GET /inventory-transactions should succeed').toBe(
    200,
  )

  return (await response.json()) as TransactionPage
}

/**
 * Returns a seeded product that already has ledger entries, so the detail page
 * can show movement rows without the suite creating unreferenced batches.
 */
export async function latestMovementProductId(
  request: APIRequestContext,
  token: string,
): Promise<number | null> {
  const response = await request.get(`${API_URL}/inventory-transactions/`, {
    headers: authHeader(token),
    params: { skip: 0, limit: 1, sort: 'performed_at', order: 'desc' },
  })

  expect(response.status(), 'GET /inventory-transactions should succeed').toBe(
    200,
  )

  const body = (await response.json()) as {
    data: { product_id: number }[]
  }

  return body.data[0]?.product_id ?? null
}
