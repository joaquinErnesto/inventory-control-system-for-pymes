import { useQuery } from '@tanstack/react-query'
import {
  queryKeys,
  type BatchListParams,
  type SearchParams,
} from '../../../shared/api/queryKeys'
import { POS_BATCH_LIMIT, POS_SEARCH_LIMIT } from '../constants'
import { mapPosProducts, mapSellableBatches } from '../mappers'
import {
  fetchSellableBatches,
  searchPosProducts,
} from '../services/salesService'

/**
 * `FR-SALES-01`: looks products up with `GET /products/search/?q=`. The query
 * stays disabled until the debounced term has at least one character.
 */
export function usePosProductSearch(query: string) {
  const params: SearchParams = {
    q: query,
    skip: 0,
    limit: POS_SEARCH_LIMIT,
  }

  return useQuery({
    queryKey: queryKeys.products.search(params),
    queryFn: () => searchPosProducts(params),
    enabled: query.length > 0,
    select: mapPosProducts,
  })
}

/**
 * `FR-SALES-01`: loads the selected product's sellable batches. The backend
 * applies `product_id` and `has_stock=true`; the client never filters pages.
 */
export function useSellableBatches(productId: number | null) {
  const params: BatchListParams = {
    skip: 0,
    limit: POS_BATCH_LIMIT,
    sort: 'expiration_date',
    order: 'asc',
    product_id: productId ?? 0,
    has_stock: true,
  }

  return useQuery({
    queryKey: queryKeys.batches.list(params),
    queryFn: () => fetchSellableBatches(params),
    enabled: productId !== null,
    select: mapSellableBatches,
  })
}
