import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '../../../shared/api/queryKeys'
import {
  EXPIRING_DAYS_MAX,
  EXPIRING_DAYS_MIN,
} from '../constants'
import { mapExpiringBatches } from '../mappers'
import { fetchExpiringSoon } from '../services/reportsService'

/**
 * `FR-REP-03`: the `days` window is part of the query key, and the query is
 * disabled outside the 1–365 range the backend accepts.
 */
export function useExpiringSoon(days: number) {
  return useQuery({
    queryKey: queryKeys.reports.expiringSoon(days),
    queryFn: () => fetchExpiringSoon(days),
    enabled: days >= EXPIRING_DAYS_MIN && days <= EXPIRING_DAYS_MAX,
    select: mapExpiringBatches,
  })
}
