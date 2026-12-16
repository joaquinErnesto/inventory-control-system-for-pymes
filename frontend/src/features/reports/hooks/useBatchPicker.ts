import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  queryKeys,
  type SortedListParams,
} from '../../../shared/api/queryKeys'
import { mapBatchPicker } from '../mappers'
import { fetchBatchPicker } from '../services/reportsService'

/**
 * `FR-REP-07`: the selector is a server-paginated `GET /batches` page, so the
 * page number is part of the query key and the previous page stays visible
 * while the next one loads.
 */
export function useBatchPicker(params: SortedListParams) {
  return useQuery({
    queryKey: queryKeys.reports.batchPicker(params),
    queryFn: () => fetchBatchPicker(params),
    select: mapBatchPicker,
    placeholderData: keepPreviousData,
  })
}
