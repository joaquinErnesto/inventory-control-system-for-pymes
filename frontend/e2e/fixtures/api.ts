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

export type UserPayload = {
  username: string
  password: string
  role: 'admin' | 'employee'
}

export async function createUser(
  request: APIRequestContext,
  token: string,
  payload: UserPayload,
): Promise<UserRecord> {
  const response = await request.post(`${API_URL}/users/`, {
    headers: authHeader(token),
    data: payload,
  })

  expect(response.status(), 'POST /users should succeed').toBe(201)

  const body = (await response.json()) as { data: UserRecord }

  return body.data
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
  product_id: number
  batch_id: number | null
  sale_id: number | null
  loss_id: number | null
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
 * The call both dashboards perform. `today/activity` is role-scoped by the
 * backend, so an employee token returns only that employee's movements
 * (`FR-DASH-02`).
 */
export async function listTodayActivity(
  request: APIRequestContext,
  token: string,
  params: Record<string, string | number> = {},
): Promise<TransactionPage> {
  const response = await request.get(
    `${API_URL}/inventory-transactions/today/activity`,
    { headers: authHeader(token), params },
  )

  expect(
    response.status(),
    'GET /inventory-transactions/today/activity should succeed',
  ).toBe(200)

  return (await response.json()) as TransactionPage
}

/**
 * The newest ledger entry with the names `B3` joins onto it, so the product
 * detail can be checked against the same values the API returns.
 */
export async function latestMovement(
  request: APIRequestContext,
  token: string,
): Promise<{
  product_id: number
  batch_number: string | null
  username: string
} | null> {
  const response = await request.get(`${API_URL}/inventory-transactions/`, {
    headers: authHeader(token),
    params: { skip: 0, limit: 1, sort: 'performed_at', order: 'desc' },
  })

  expect(response.status(), 'GET /inventory-transactions should succeed').toBe(
    200,
  )

  const body = (await response.json()) as {
    data: { product_id: number; batch_number: string | null; username: string }[]
  }

  return body.data[0] ?? null
}

// ---------------------------------------------------------------------------
// Inventory, sales, losses and reports
// ---------------------------------------------------------------------------

export type BatchRecord = {
  id: number
  product_id: number
  supplier_id: number | null
  batch_number: string | null
  initial_quantity: number
  current_quantity: number
  cost_price: string
  selling_price: string
  expiration_date: string | null
  received_date: string
}

export type BatchPayload = {
  product_id: number
  supplier_id: number | null
  batch_number: string
  initial_quantity: number
  cost_price: string
  selling_price: string
  expiration_date: string
  notes: string | null
}

export type PaginationRecord = {
  page: number
  page_size: number
  total_items: number
  total_pages: number
  has_next: boolean
  has_previous: boolean
}

export type PaginatedRecords<T> = {
  data: T[]
  pagination: PaginationRecord
}

export async function listBatches(
  request: APIRequestContext,
  token: string,
  params: Record<string, string | number> = {},
): Promise<PaginatedRecords<BatchRecord>> {
  const response = await request.get(`${API_URL}/batches/`, {
    headers: authHeader(token),
    params,
  })

  expect(response.status(), 'GET /batches should succeed').toBe(200)

  return (await response.json()) as PaginatedRecords<BatchRecord>
}

export async function receiveBatch(
  request: APIRequestContext,
  token: string,
  payload: BatchPayload,
): Promise<BatchRecord> {
  const response = await request.post(`${API_URL}/batches/`, {
    headers: authHeader(token),
    data: payload,
  })

  expect(response.status(), 'POST /batches should succeed').toBe(201)

  const body = (await response.json()) as { data: BatchRecord }

  return body.data
}

export async function deleteBatch(
  request: APIRequestContext,
  token: string,
  batchId: number,
): Promise<void> {
  await request.delete(`${API_URL}/batches/${batchId}`, {
    headers: authHeader(token),
  })
}

export async function findBatchByNumber(
  request: APIRequestContext,
  token: string,
  batchNumber: string,
): Promise<BatchRecord | null> {
  const page = await listBatches(request, token, {
    skip: 0,
    limit: 100,
    sort: 'received_date',
    order: 'desc',
  })

  return page.data.find((batch) => batch.batch_number === batchNumber) ?? null
}

export type CategoryRecordPage = PaginatedRecords<CategoryRecord>
export type SupplierPage = PaginatedRecords<SupplierRecord>

export async function listCategories(
  request: APIRequestContext,
  token: string,
): Promise<PaginatedRecords<CategoryRecord>> {
  const response = await request.get(`${API_URL}/categories/`, {
    headers: authHeader(token),
    params: { skip: 0, limit: 100, sort: 'name', order: 'asc' },
  })

  expect(response.status(), 'GET /categories should succeed').toBe(200)

  return (await response.json()) as PaginatedRecords<CategoryRecord>
}

export async function listSuppliers(
  request: APIRequestContext,
  token: string,
): Promise<PaginatedRecords<SupplierRecord>> {
  const response = await request.get(`${API_URL}/suppliers/`, {
    headers: authHeader(token),
    params: { skip: 0, limit: 100, sort: 'name', order: 'asc' },
  })

  expect(response.status(), 'GET /suppliers should succeed').toBe(200)

  return (await response.json()) as PaginatedRecords<SupplierRecord>
}

export type SaleRecord = {
  id: number
  customer_id: number | null
  user_id: number
  payment_method: string
  payment_status: string
  total_amount: string
  sold_at: string
}

export type SaleDetailRecord = SaleRecord & {
  customer_name: string | null
  employee_username: string
  items: Array<{
    product_id: number
    product_name: string
    batch_id: number
    quantity_sold: number
    unit_price: string
    subtotal: string
  }>
}

export async function getSale(
  request: APIRequestContext,
  token: string,
  saleId: number,
): Promise<SaleDetailRecord> {
  const response = await request.get(`${API_URL}/sales/${saleId}`, {
    headers: authHeader(token),
  })

  expect(response.status(), 'GET /sales/{id} should succeed').toBe(200)

  const body = (await response.json()) as { data: SaleDetailRecord }

  return body.data
}

export async function createSale(
  request: APIRequestContext,
  token: string,
  payload: {
    customer_id: number | null
    payment_method: string
    payment_status: string
    items: Array<{
      product_id: number
      quantity_sold: number
      unit_price: string
    }>
  },
): Promise<SaleRecord> {
  const response = await request.post(`${API_URL}/sales/`, {
    headers: authHeader(token),
    data: payload,
  })

  expect(response.status(), 'POST /sales should succeed').toBe(201)

  const body = (await response.json()) as { data: SaleRecord }

  return body.data
}

export type UserRecord = {
  id: number
  username: string
  role: string
}

export async function listUsers(
  request: APIRequestContext,
  token: string,
): Promise<PaginatedRecords<UserRecord>> {
  const response = await request.get(`${API_URL}/users/`, {
    headers: authHeader(token),
    params: { skip: 0, limit: 100, sort: 'created_at', order: 'desc' },
  })

  expect(response.status(), 'GET /users should succeed').toBe(200)

  return (await response.json()) as PaginatedRecords<UserRecord>
}

export async function deleteUser(
  request: APIRequestContext,
  token: string,
  userId: number,
): Promise<void> {
  await request.delete(`${API_URL}/users/${userId}`, {
    headers: authHeader(token),
  })
}

export type BatchAuditRecord = {
  batch_id: number
  product_name: string
  batch_number: string | null
  initial_quantity: number
  current_quantity: number
  audit_trail: Array<{
    performed_at: string
    type: string
    quantity_change: number
    user_id: number
    sale_id: number | null
    loss_id: number | null
    notes: string | null
  }>
}

export async function getBatchAudit(
  request: APIRequestContext,
  token: string,
  batchId: number,
): Promise<BatchAuditRecord> {
  const response = await request.get(
    `${API_URL}/reports/batch-audit/${batchId}`,
    { headers: authHeader(token) },
  )

  expect(
    response.status(),
    'GET /reports/batch-audit/{id} should succeed',
  ).toBe(200)

  const body = (await response.json()) as { data: BatchAuditRecord }

  return body.data
}

export async function getBatch(
  request: APIRequestContext,
  token: string,
  batchId: number,
): Promise<BatchRecord> {
  const response = await request.get(`${API_URL}/batches/${batchId}`, {
    headers: authHeader(token),
  })

  expect(response.status(), 'GET /batches/{id} should succeed').toBe(200)

  const body = (await response.json()) as { data: BatchRecord }

  return body.data
}

export async function searchProducts(
  request: APIRequestContext,
  token: string,
  q: string,
): Promise<ProductRecord[]> {
  const response = await request.get(`${API_URL}/products/search/`, {
    headers: authHeader(token),
    params: { q, skip: 0, limit: 50 },
  })

  expect(response.status(), 'GET /products/search/ should succeed').toBe(200)

  const body = (await response.json()) as { data: ProductRecord[] }

  return body.data
}

export async function listSales(
  request: APIRequestContext,
  token: string,
  params: Record<string, string | number> = {},
): Promise<PaginatedRecords<SaleRecord>> {
  const response = await request.get(`${API_URL}/sales/`, {
    headers: authHeader(token),
    params,
  })

  expect(response.status(), 'GET /sales should succeed').toBe(200)

  return (await response.json()) as PaginatedRecords<SaleRecord>
}

export type LossRecord = {
  id: number
  batch_id: number
  quantity_lost: number
  reason: string
  notes: string | null
  user_id: number
  logged_at: string
}

export async function listLosses(
  request: APIRequestContext,
  token: string,
  params: Record<string, string | number> = {},
): Promise<PaginatedRecords<LossRecord>> {
  const response = await request.get(`${API_URL}/losses/`, {
    headers: authHeader(token),
    params,
  })

  expect(response.status(), 'GET /losses should succeed').toBe(200)

  return (await response.json()) as PaginatedRecords<LossRecord>
}

export async function createLoss(
  request: APIRequestContext,
  token: string,
  payload: {
    batch_id: number
    quantity_lost: number
    reason: string
    notes: string | null
  },
): Promise<LossRecord> {
  const response = await request.post(`${API_URL}/losses/`, {
    headers: authHeader(token),
    data: payload,
  })

  expect(response.status(), 'POST /losses should succeed').toBe(201)

  const body = (await response.json()) as { data: LossRecord }

  return body.data
}

export type LowStockRecord = {
  product_id: number
  product_name: string
  current_stock: number
  min_threshold: number
  status: 'REORDER_NOW' | 'AT_THRESHOLD'
}

export async function listLowStock(
  request: APIRequestContext,
  token: string,
): Promise<LowStockRecord[]> {
  const response = await request.get(`${API_URL}/reports/low-stock`, {
    headers: authHeader(token),
  })

  expect(response.status(), 'GET /reports/low-stock should succeed').toBe(200)

  const body = (await response.json()) as { data: LowStockRecord[] }

  return body.data
}

export type ExpiringBatchRecord = {
  batch_id: number
  product_id: number
  product_name: string
  batch_number: string | null
  supplier: string | null
  current_quantity: number
  cost_price: string
  selling_price: string
  expiration_date: string
  days_remaining: number
}

export async function listExpiringSoon(
  request: APIRequestContext,
  token: string,
  days: number,
): Promise<ExpiringBatchRecord[]> {
  const response = await request.get(`${API_URL}/reports/expiring-soon`, {
    headers: authHeader(token),
    params: { days },
  })

  expect(
    response.status(),
    'GET /reports/expiring-soon should succeed',
  ).toBe(200)

  const body = (await response.json()) as { data: ExpiringBatchRecord[] }

  return body.data
}

export type SalesPerformanceRecord = {
  start_date: string
  end_date: string
  customer_id: number | null
  total_sales_count: number
  total_revenue: string
  average_sale: string
  sales_records: SaleRecord[]
}

export async function getSalesPerformance(
  request: APIRequestContext,
  token: string,
  startDate: string,
  endDate: string,
): Promise<SalesPerformanceRecord> {
  const response = await request.get(
    `${API_URL}/reports/sales-performance`,
    {
      headers: authHeader(token),
      params: { start_date: startDate, end_date: endDate },
    },
  )

  expect(
    response.status(),
    'GET /reports/sales-performance should succeed',
  ).toBe(200)

  const body = (await response.json()) as { data: SalesPerformanceRecord }

  return body.data
}
