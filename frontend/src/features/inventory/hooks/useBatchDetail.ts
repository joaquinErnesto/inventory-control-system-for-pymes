import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '../../../shared/api/queryKeys'
import { fetchBatch, fetchBatchAudit } from '../services/inventoryService'

/**
 * FR-INV-05: the reception flow navigates to `GET /batches/{id}`.
 */
export function useBatchDetail(id: number | null) {
  return useQuery({
    queryKey: queryKeys.batches.detail(id ?? 0),
    queryFn: () => fetchBatch(id ?? 0),
    enabled: id !== null,
  })
}

/**
 * FR-INV-06: the audit endpoint is admin-only, so callers pass `null` for
 * other roles and the query never runs.
 */
export function useBatchAudit(batchId: number | null) {
  return useQuery({
    queryKey: queryKeys.reports.batchAudit(batchId ?? 0),
    queryFn: () => fetchBatchAudit(batchId ?? 0),
    enabled: batchId !== null,
  })
}
