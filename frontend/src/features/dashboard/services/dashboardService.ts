import { http } from '../../../shared/api/http'
import type { SalesPerformanceParams, SortedListParams } from '../../../shared/api/queryKeys'
import type { ApiListResponse, ApiSuccessResponse } from '../../../shared/types/api'
import type {
  ExpiringBatchDto,
  InventoryTransactionDto,
  InventoryTransactionSummaryDto,
  LowStockItemDto,
  ProductSummaryDto,
  SaleSummaryDto,
  SalesPerformanceDto,
} from '../types'

export async function fetchLowStockReport(): Promise<
  ApiSuccessResponse<LowStockItemDto[]>
> {
  const { data } = await http.get<ApiSuccessResponse<LowStockItemDto[]>>(
    '/reports/low-stock',
  )

  return data
}

export async function fetchExpiringSoonReport(
  days: number,
): Promise<ApiSuccessResponse<ExpiringBatchDto[]>> {
  const { data } = await http.get<ApiSuccessResponse<ExpiringBatchDto[]>>(
    '/reports/expiring-soon',
    { params: { days } },
  )

  return data
}

export async function fetchTodayActivity(
  params: SortedListParams,
): Promise<ApiListResponse<InventoryTransactionDto>> {
  const { data } = await http.get<ApiListResponse<InventoryTransactionDto>>(
    '/inventory-transactions/today/activity',
    { params },
  )

  return data
}

export async function fetchRecentSales(
  params: SortedListParams,
): Promise<ApiListResponse<SaleSummaryDto>> {
  const { data } = await http.get<ApiListResponse<SaleSummaryDto>>('/sales/', {
    params,
  })

  return data
}

export async function fetchSalesPerformance(
  params: SalesPerformanceParams,
): Promise<ApiSuccessResponse<SalesPerformanceDto>> {
  const { data } = await http.get<ApiSuccessResponse<SalesPerformanceDto>>(
    '/reports/sales-performance',
    { params },
  )

  return data
}

export async function fetchTransactionSummary(): Promise<
  ApiSuccessResponse<InventoryTransactionSummaryDto>
> {
  const { data } = await http.get<
    ApiSuccessResponse<InventoryTransactionSummaryDto>
  >('/inventory-transactions/summary/overview')

  return data
}

export async function fetchQuickCatalog(
  params: SortedListParams,
): Promise<ApiListResponse<ProductSummaryDto>> {
  const { data } = await http.get<ApiListResponse<ProductSummaryDto>>(
    '/products/',
    { params },
  )

  return data
}
