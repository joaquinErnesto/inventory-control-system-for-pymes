import { useQuery } from '@tanstack/react-query'
import {
  queryKeys,
  type BatchListParams,
  type SearchParams,
} from '../../../shared/api/queryKeys'
import {
  LOSS_BATCH_LIMIT,
  LOSS_SEARCH_LIMIT,
} from '../constants'
import { mapLossBatches, mapLossProducts } from '../mappers'
import { fetchLossBatches, searchLossProducts } from '../services/lossesService'

/**
 * `FR-LOSS-02`: the loss form searches products on the server. The query stays
 * disabled until the debounced term has at least one character.
 */
export function useLossProductSearch(query: string) {
  const params: SearchParams = {
    q: query,
    skip: 0,
    limit: LOSS_SEARCH_LIMIT,
  }

  return useQuery({
    queryKey: queryKeys.products.search(params),
    queryFn: () => searchLossProducts(params),
    enabled: query.length > 0,
    select: mapLossProducts,
  })
}

/**
 * `FR-LOSS-02` + `FR-LOSS-04`: sellable batches of the selected product. The
 * backend applies `product_id` and `has_stock=true`; the client never filters
 * pages, and each option carries the stock used to cap the quantity.
 */
export function useLossBatches(productId: number | null) {
  const params: BatchListParams = {
    skip: 0,
    limit: LOSS_BATCH_LIMIT,
    sort: 'expiration_date',
    order: 'asc',
    product_id: productId ?? 0,
    has_stock: true,
  }

  return useQuery({
    queryKey: queryKeys.batches.list(params),
    queryFn: () => fetchLossBatches(params),
    enabled: productId !== null,
    select: mapLossBatches,
  })
}
