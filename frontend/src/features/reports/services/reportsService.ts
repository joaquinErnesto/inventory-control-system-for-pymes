import { http } from '../../../shared/api/http'
import type { SalesPerformanceParams, SortedListParams } from '../../../shared/api/queryKeys'
import type { ApiListResponse, ApiSuccessResponse } from '../../../shared/types/api'
import type {
  BatchAuditReportDto,
  BatchPickerDto,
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

/**
 * `FR-REP-07`: the batch selector reads the same server-paginated list as the
 * inventory screen; no client-side search is invented because `GET /batches`
 * has no free-text parameter.
 */
export async function fetchBatchPicker(
  params: SortedListParams,
): Promise<ApiListResponse<BatchPickerDto>> {
  const { data } = await http.get<ApiListResponse<BatchPickerDto>>('/batches/', {
    params,
  })

  return data
}

/**
 * `FR-REP-07`: admin-only audit endpoint; the backend returns 404 when the
 * batch does not exist.
 */
export async function fetchBatchAuditReport(
  batchId: number,
): Promise<BatchAuditReportDto> {
  const { data } = await http.get<ApiSuccessResponse<BatchAuditReportDto>>(
    `/reports/batch-audit/${batchId}`,
  )

  return data.data
}
