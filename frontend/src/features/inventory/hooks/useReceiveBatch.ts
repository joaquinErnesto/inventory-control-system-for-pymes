import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { invalidateForMutation } from '../../../shared/api/invalidation'
import {
  queryKeys,
  type SearchParams,
} from '../../../shared/api/queryKeys'
import { RECEIVE_SEARCH_LIMIT } from '../constants'
import { mapBatchFormToPayload } from '../mappers'
import {
  createBatch,
  searchProductsCatalog,
  searchSuppliersCatalog,
} from '../services/inventoryService'
import type { ReceiveBatchFormValues } from '../types'

function searchParams(query: string): SearchParams {
  return { q: query, skip: 0, limit: RECEIVE_SEARCH_LIMIT }
}

/**
 * `FR-INV-03`: product selection reuses the existing `GET /products/search/`
 * endpoint, which already filters active products server-side.
 */
export function useProductSearch(query: string) {
  const params = searchParams(query)

  return useQuery({
    queryKey: queryKeys.products.search(params),
    queryFn: () => searchProductsCatalog(params),
    enabled: query.length > 0,
    placeholderData: keepPreviousData,
  })
}

export function useSupplierSearch(query: string) {
  const params = searchParams(query)

  return useQuery({
    queryKey: queryKeys.suppliers.search(params),
    queryFn: () => searchSuppliersCatalog(params),
    enabled: query.length > 0,
    placeholderData: keepPreviousData,
  })
}

export function useReceiveBatch() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (values: ReceiveBatchFormValues) =>
      createBatch(mapBatchFormToPayload(values)),
    onSuccess: () =>
      invalidateForMutation(queryClient, 'batch'),
  })
}
