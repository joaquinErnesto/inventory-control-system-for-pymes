import { http } from '../../../shared/api/http'
import type {
  MovementListParams,
  SortedListParams,
} from '../../../shared/api/queryKeys'
import type { ApiListResponse, ApiSuccessResponse } from '../../../shared/types/api'
import type {
  BatchCatalogDto,
  InventoryTransactionDto,
  ProductCatalogDto,
  TransactionSummaryDto,
  UserCatalogDto,
} from '../types'

export async function fetchTransactions(
  params: MovementListParams,
): Promise<ApiListResponse<InventoryTransactionDto>> {
  const { data } = await http.get<ApiListResponse<InventoryTransactionDto>>(
    '/inventory-transactions/',
    { params },
  )

  return data
}

/**
 * FR-MOV-04: the backend applies the role scope, so the same call returns
 * system-wide totals for an admin and only the employee's totals otherwise.
 */
export async function fetchTransactionSummary(): Promise<
  ApiSuccessResponse<TransactionSummaryDto>
> {
  const { data } = await http.get<ApiSuccessResponse<TransactionSummaryDto>>(
    '/inventory-transactions/summary/overview',
  )

  return data
}

export async function fetchMovementProductCatalog(
  params: SortedListParams,
): Promise<ApiListResponse<ProductCatalogDto>> {
  const { data } = await http.get<ApiListResponse<ProductCatalogDto>>(
    '/products/',
    { params },
  )

  return data
}

export async function fetchMovementBatchCatalog(
  params: SortedListParams,
): Promise<ApiListResponse<BatchCatalogDto>> {
  const { data } = await http.get<ApiListResponse<BatchCatalogDto>>('/batches/', {
    params,
  })

  return data
}

export async function fetchMovementUserCatalog(
  params: SortedListParams,
): Promise<ApiListResponse<UserCatalogDto>> {
  const { data } = await http.get<ApiListResponse<UserCatalogDto>>('/users/', {
    params,
  })

  return data
}
