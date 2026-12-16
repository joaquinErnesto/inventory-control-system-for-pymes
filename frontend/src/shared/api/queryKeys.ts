import type {
  LossReasonValue,
  PaymentMethodValue,
  PaymentStatusValue,
} from '../constants/enums'

export type SortOrder = 'asc' | 'desc'

export type PaginationParams = {
  skip: number
  limit: number
}

export type SortedListParams = PaginationParams & {
  sort: string
  order: SortOrder
}

export type SearchParams = PaginationParams & {
  q: string
}

export type BatchListParams = SortedListParams & {
  product_id?: number
  supplier_id?: number
  has_stock?: boolean
  expires_before?: string
}

export type MovementListParams = SortedListParams & {
  product_id?: number
  batch_id?: number
  user_id?: number
  transaction_type?: 'IN' | 'OUT' | 'LOSS' | 'ADJUSTMENT'
  sale_id?: number
  loss_id?: number
  start_date?: string
  end_date?: string
}

/**
 * `B5`: server-side filters of `GET /sales`. Every value is optional; the
 * client never filters a loaded page.
 */
export type SaleListParams = SortedListParams & {
  customer_id?: number
  user_id?: number
  payment_method?: PaymentMethodValue
  payment_status?: PaymentStatusValue
  start_date?: string
  end_date?: string
}

/**
 * `B5`: server-side filters of `GET /losses`. `user_id` is ignored by the
 * backend for employees, who always see their own records.
 */
export type LossListParams = SortedListParams & {
  product_id?: number
  reason?: LossReasonValue
  user_id?: number
  start_date?: string
  end_date?: string
}

export type SalesPerformanceParams = {
  start_date: string
  end_date: string
  customer_id?: number
}

const authKeys = ['auth'] as const
const productKeys = ['products'] as const
const batchKeys = ['batches'] as const
const saleKeys = ['sales'] as const
const lossKeys = ['losses'] as const
const movementKeys = ['movements'] as const
const categoryKeys = ['categories'] as const
const supplierKeys = ['suppliers'] as const
const customerKeys = ['customers'] as const
const userKeys = ['users'] as const
const reportKeys = ['reports'] as const

export const queryKeys = {
  auth: {
    all: authKeys,
    session: () => [...authKeys, 'session'] as const,
  },
  products: {
    all: productKeys,
    list: (params: SortedListParams) => [...productKeys, 'list', params] as const,
    search: (params: SearchParams) => [...productKeys, 'search', params] as const,
    detail: (id: number) => [...productKeys, 'detail', id] as const,
    name: (id: number) => [...productKeys, 'name', id] as const,
  },
  batches: {
    all: batchKeys,
    list: (params: BatchListParams) => [...batchKeys, 'list', params] as const,
    detail: (id: number) => [...batchKeys, 'detail', id] as const,
  },
  sales: {
    all: saleKeys,
    list: (params: SaleListParams) => [...saleKeys, 'list', params] as const,
    detail: (id: number) => [...saleKeys, 'detail', id] as const,
  },
  losses: {
    all: lossKeys,
    list: (params: LossListParams) => [...lossKeys, 'list', params] as const,
    detail: (id: number) => [...lossKeys, 'detail', id] as const,
  },
  movements: {
    all: movementKeys,
    list: (params: MovementListParams) => [...movementKeys, 'list', params] as const,
    detail: (id: number) => [...movementKeys, 'detail', id] as const,
    summary: () => [...movementKeys, 'summary'] as const,
    todayActivity: (params: SortedListParams) =>
      [...movementKeys, 'today-activity', params] as const,
  },
  categories: {
    all: categoryKeys,
    list: (params: SortedListParams) => [...categoryKeys, 'list', params] as const,
    detail: (id: number) => [...categoryKeys, 'detail', id] as const,
  },
  suppliers: {
    all: supplierKeys,
    list: (params: SortedListParams) => [...supplierKeys, 'list', params] as const,
    search: (params: SearchParams) => [...supplierKeys, 'search', params] as const,
    detail: (id: number) => [...supplierKeys, 'detail', id] as const,
    name: (id: number) => [...supplierKeys, 'name', id] as const,
  },
  customers: {
    all: customerKeys,
    list: (params: SortedListParams) => [...customerKeys, 'list', params] as const,
    search: (params: SearchParams) => [...customerKeys, 'search', params] as const,
    detail: (id: number) => [...customerKeys, 'detail', id] as const,
  },
  users: {
    all: userKeys,
    list: (params: SortedListParams) => [...userKeys, 'list', params] as const,
    search: (params: SearchParams) => [...userKeys, 'search', params] as const,
    detail: (id: number) => [...userKeys, 'detail', id] as const,
    me: () => [...userKeys, 'me'] as const,
  },
  reports: {
    all: reportKeys,
    lowStock: () => [...reportKeys, 'low-stock'] as const,
    batchAudit: (batchId: number) => [...reportKeys, 'batch-audit', batchId] as const,
    batchPicker: (params: SortedListParams) =>
      [...reportKeys, 'batch-picker', params] as const,
    salesPerformance: (params: SalesPerformanceParams) =>
      [...reportKeys, 'sales-performance', params] as const,
    expiringSoon: (days: number) => [...reportKeys, 'expiring-soon', days] as const,
  },
} as const
