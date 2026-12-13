import { useCallback } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  queryKeys,
  type MovementListParams,
} from '../../../shared/api/queryKeys'
import type { ApiListResponse } from '../../../shared/types/api'
import { mapMovements } from '../mappers'
import { fetchTransactions } from '../services/transactionsService'
import type { InventoryTransactionDto } from '../types'

export function useTransactions(
  params: MovementListParams,
  productNames: ReadonlyMap<number, string>,
  batchNumbers: ReadonlyMap<number, string>,
  userNames: ReadonlyMap<number, string>,
) {
  const selectMovements = useCallback(
    (response: ApiListResponse<InventoryTransactionDto>) =>
      mapMovements(response, { productNames, batchNumbers, userNames }),
    [productNames, batchNumbers, userNames],
  )

  return useQuery({
    queryKey: queryKeys.movements.list(params),
    queryFn: () => fetchTransactions(params),
    select: selectMovements,
    placeholderData: keepPreviousData,
  })
}
