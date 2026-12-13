import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '../../../shared/api/queryKeys'
import { mapTransactionSummary } from '../mappers'
import { fetchTransactionSummary } from '../services/transactionsService'

export function useTransactionSummary() {
  return useQuery({
    queryKey: queryKeys.movements.summary(),
    queryFn: fetchTransactionSummary,
    select: mapTransactionSummary,
  })
}
