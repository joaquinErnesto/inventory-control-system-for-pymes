import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  queryKeys,
  type SalesPerformanceParams,
} from '../../../shared/api/queryKeys'
import { mapSalesPerformance } from '../mappers'
import { fetchSalesPerformance } from '../services/reportsService'

/**
 * `FR-REP-04`: both dates are required, so the query stays disabled until the
 * form produces a complete range. The previous report stays visible while a
 * new range loads.
 */
export function useSalesPerformance(params: SalesPerformanceParams | null) {
  return useQuery({
    queryKey: queryKeys.reports.salesPerformance(
      params ?? { start_date: '', end_date: '' },
    ),
    queryFn: () =>
      fetchSalesPerformance(params ?? { start_date: '', end_date: '' }),
    enabled: params !== null,
    select: mapSalesPerformance,
    placeholderData: keepPreviousData,
  })
}
