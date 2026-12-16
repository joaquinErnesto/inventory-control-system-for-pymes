import type {
  BatchListParams,
  SortOrder,
} from '../../shared/api/queryKeys'
import { BATCH_PAGE_SIZE, type BatchSortField } from './constants'
import type { BatchFilterValues } from './types'

export const EMPTY_BATCH_FILTERS: BatchFilterValues = {
  supplierId: '',
  hasStock: false,
  expiresBefore: '',
}

function toSupplierId(value: string): number | undefined {
  const id = Number.parseInt(value, 10)

  return Number.isInteger(id) && id > 0 ? id : undefined
}

/**
 * FR-INV-02: every control maps to a real query parameter of `GET /batches`
 * (`supplier_id`, `has_stock` and `expires_before`). Empty controls are
 * omitted so the backend receives no filter, and nothing is filtered on the
 * client.
 */
export function buildBatchListParams(
  filters: BatchFilterValues,
  page: number,
  sort: BatchSortField,
  order: SortOrder,
): BatchListParams {
  const params: BatchListParams = {
    skip: (page - 1) * BATCH_PAGE_SIZE,
    limit: BATCH_PAGE_SIZE,
    sort,
    order,
  }

  const supplierId = toSupplierId(filters.supplierId)

  if (supplierId !== undefined) {
    params.supplier_id = supplierId
  }

  if (filters.hasStock) {
    params.has_stock = true
  }

  if (filters.expiresBefore) {
    params.expires_before = filters.expiresBefore
  }

  return params
}

export function hasActiveBatchFilters(filters: BatchFilterValues): boolean {
  return (
    filters.supplierId !== '' ||
    filters.hasStock ||
    filters.expiresBefore !== ''
  )
}
