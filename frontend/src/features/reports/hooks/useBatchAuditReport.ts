import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '../../../shared/api/queryKeys'
import { fetchBatchAuditReport } from '../services/reportsService'

/**
 * `FR-REP-07`: the audit endpoint is admin-only, so callers pass `null` for an
 * invalid route parameter and the query never runs.
 */
export function useBatchAuditReport(batchId: number | null) {
  return useQuery({
    queryKey: queryKeys.reports.batchAudit(batchId ?? 0),
    queryFn: () => fetchBatchAuditReport(batchId ?? 0),
    enabled: batchId !== null,
  })
}
