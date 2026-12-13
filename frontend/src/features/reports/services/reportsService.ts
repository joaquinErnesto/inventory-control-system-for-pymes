import { http } from '../../../shared/api/http'
import type { SalesPerformanceParams } from '../../../shared/api/queryKeys'
import type { ApiSuccessResponse } from '../../../shared/types/api'
import type {
  ExpiringBatchDto,
  LowStockItemDto,
  SalesPerformanceDto,
} from '../types'

/**
 * `FR-REP-02`: unpaginated report; the endpoint returns every product at or
 * below its threshold, already filtered by the backend.
 */
export async function fetchLowStock(): Promise<LowStockItemDto[]> {
  const { data } = await http.get<ApiSuccessResponse<LowStockItemDto[]>>(
    '/reports/low-stock',
  )

  return data.data
}

/**
 * `FR-REP-03`: the backend validates `days` (1–365) and returns the batches
 * ordered by expiration.
 */
export async function fetchExpiringSoon(days: number): Promise<ExpiringBatchDto[]> {
  const { data } = await http.get<ApiSuccessResponse<ExpiringBatchDto[]>>(
    '/reports/expiring-soon',
    { params: { days } },
  )

  return data.data
}

/**
 * `FR-REP-04`: both dates are required by the backend; the range is sent as
 * local wall-clock values without timezone.
 */
export async function fetchSalesPerformance(
  params: SalesPerformanceParams,
): Promise<SalesPerformanceDto> {
  const { data } = await http.get<ApiSuccessResponse<SalesPerformanceDto>>(
    '/reports/sales-performance',
    { params },
  )

  return data.data
}
