import { useCallback } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  queryKeys,
  type LossListParams,
} from '../../../shared/api/queryKeys'
import type { ApiListResponse } from '../../../shared/types/api'
import { mapLosses } from '../mappers'
import { fetchLosses } from '../services/lossesService'
import type { LossLogDto } from '../types'

/**
 * `FR-LOSS-01`: paginated list from `GET /losses`. The backend already scopes
 * an employee to their own records, so no `user_id` is sent. `B5` filters are
 * part of the server query and never applied to a loaded page.
 */
export function useLosses(params: LossListParams) {
  const selectLosses = useCallback(
    (response: ApiListResponse<LossLogDto>) => mapLosses(response),
    [],
  )

  return useQuery({
    queryKey: queryKeys.losses.list(params),
    queryFn: () => fetchLosses(params),
    select: selectLosses,
    placeholderData: keepPreviousData,
  })
}
