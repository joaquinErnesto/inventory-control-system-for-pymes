import { useMemo } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  queryKeys,
  type SortedListParams,
} from '../../../shared/api/queryKeys'
import { BATCH_CATALOG_LIMIT } from '../constants'
import { mapBatches } from '../mappers'
import { fetchBatches, fetchSupplierCatalog } from '../services/inventoryService'
import type { CatalogOption } from '../types'

const CATALOG_PARAMS: SortedListParams = {
  skip: 0,
  limit: BATCH_CATALOG_LIMIT,
  sort: 'name',
  order: 'asc',
}

const CATALOG_STALE_TIME = 5 * 60 * 1000

/**
 * FR-INV-02: the supplier filter is fed by the real catalog, ordered by name.
 * It shares the query key with the name lookup, so opening the list does not
 * add a second request.
 */
export function useSupplierOptions(): CatalogOption[] {
  const { data } = useQuery({
    queryKey: queryKeys.suppliers.list(CATALOG_PARAMS),
    queryFn: () => fetchSupplierCatalog(CATALOG_PARAMS),
    staleTime: CATALOG_STALE_TIME,
  })

  return useMemo(
    () =>
      data?.data.map((supplier) => ({
        id: supplier.id,
        name: supplier.name,
        detail: null,
      })) ?? [],
    [data],
  )
}

/**
 * FR-INV-01: `GET /batches` already carries the joined product and supplier
 * names (B3), so the list needs no catalog lookup requests.
 */
export function useBatches(params: SortedListParams) {
  return useQuery({
    queryKey: queryKeys.batches.list(params),
    queryFn: () => fetchBatches(params),
    select: mapBatches,
    placeholderData: keepPreviousData,
  })
}
