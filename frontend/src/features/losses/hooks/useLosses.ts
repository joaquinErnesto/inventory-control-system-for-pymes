import { useCallback } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  queryKeys,
  type SortedListParams,
} from '../../../shared/api/queryKeys'
import type { ApiListResponse } from '../../../shared/types/api'
import { mapLosses } from '../mappers'
import { fetchLosses } from '../services/lossesService'
import type { LossCatalogNames, LossLogDto } from '../types'

/**
 * `FR-LOSS-01`: paginated list from `GET /losses`. The backend already scopes
 * an employee to their own records, so no `user_id` is sent.
 */
export function useLosses(params: SortedListParams, names: LossCatalogNames) {
  const selectLosses = useCallback(
    (response: ApiListResponse<LossLogDto>) => mapLosses(response, names),
    [names],
  )

  return useQuery({
    queryKey: queryKeys.losses.list(params),
    queryFn: () => fetchLosses(params),
    select: selectLosses,
    placeholderData: keepPreviousData,
  })
}
