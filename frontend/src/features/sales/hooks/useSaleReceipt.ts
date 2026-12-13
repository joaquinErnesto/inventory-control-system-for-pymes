import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '../../../shared/api/queryKeys'
import { mapSaleReceipt } from '../mappers'
import { fetchSaleReceipt } from '../services/salesService'

/**
 * `FR-SALES-06`: the receipt reads `GET /sales/{id}`. The query is disabled
 * while the route parameter is not a valid sale ID, so an invalid URL never
 * sends a request with a fake ID.
 */
export function useSaleReceipt(id: number | null) {
  return useQuery({
    queryKey: queryKeys.sales.detail(id ?? 0),
    queryFn: () => fetchSaleReceipt(id ?? 0),
    enabled: id !== null,
    select: mapSaleReceipt,
  })
}
