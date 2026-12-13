import { useCallback, useMemo } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  queryKeys,
  type SortedListParams,
} from '../../../shared/api/queryKeys'
import type { ApiListResponse } from '../../../shared/types/api'
import { BATCH_CATALOG_LIMIT } from '../constants'
import { mapBatches, mapCatalogNames } from '../mappers'
import {
  fetchBatches,
  fetchProductCatalog,
  fetchSupplierCatalog,
} from '../services/inventoryService'
import type { CatalogItemDto, InventoryBatchDto } from '../types'

const CATALOG_PARAMS: SortedListParams = {
  skip: 0,
  limit: BATCH_CATALOG_LIMIT,
  sort: 'name',
  order: 'asc',
}

const CATALOG_STALE_TIME = 5 * 60 * 1000
const EMPTY_NAMES: ReadonlyMap<number, string> = new Map()

function useCatalogNames(
  queryKey: readonly unknown[],
  queryFn: () => Promise<ApiListResponse<CatalogItemDto>>,
): ReadonlyMap<number, string> {
  const { data } = useQuery({
    queryKey,
    queryFn,
    staleTime: CATALOG_STALE_TIME,
  })

  return useMemo(
    () => (data ? mapCatalogNames(data) : EMPTY_NAMES),
    [data],
  )
}

function useProductNames(): ReadonlyMap<number, string> {
  return useCatalogNames(queryKeys.products.list(CATALOG_PARAMS), () =>
    fetchProductCatalog(CATALOG_PARAMS),
  )
}

function useSupplierNames(): ReadonlyMap<number, string> {
  return useCatalogNames(queryKeys.suppliers.list(CATALOG_PARAMS), () =>
    fetchSupplierCatalog(CATALOG_PARAMS),
  )
}

export function useBatches(params: SortedListParams) {
  const productNames = useProductNames()
  const supplierNames = useSupplierNames()

  const selectBatches = useCallback(
    (response: ApiListResponse<InventoryBatchDto>) =>
      mapBatches(response, productNames, supplierNames),
    [productNames, supplierNames],
  )

  return useQuery({
    queryKey: queryKeys.batches.list(params),
    queryFn: () => fetchBatches(params),
    select: selectBatches,
    placeholderData: keepPreviousData,
  })
}
