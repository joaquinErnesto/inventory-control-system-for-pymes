import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '../../../shared/api/queryKeys'
import { mapLowStock } from '../mappers'
import { fetchLowStock } from '../services/reportsService'

/**
 * `FR-REP-02`: the low stock report is a single unpaginated response; the
 * backend already filters the products at or below their threshold.
 */
export function useLowStock() {
  return useQuery({
    queryKey: queryKeys.reports.lowStock(),
    queryFn: fetchLowStock,
    select: mapLowStock,
  })
}
