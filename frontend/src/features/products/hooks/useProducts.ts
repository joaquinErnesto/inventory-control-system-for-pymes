import { useCallback } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  queryKeys,
  type SearchParams,
  type SortedListParams,
} from '../../../shared/api/queryKeys'
import type { ApiListResponse } from '../../../shared/types/api'
import { mapProducts } from '../mappers'
import {
  fetchProducts,
  searchProducts,
} from '../services/productsService'
import type { ProductDto } from '../types'
import { useCategoryNames } from './useCategories'

export type ProductListSource =
  | { mode: 'list'; params: SortedListParams }
  | { mode: 'search'; params: SearchParams }

function requestProducts(source: ProductListSource) {
  return source.mode === 'search'
    ? searchProducts(source.params)
    : fetchProducts(source.params)
}

export function useProducts(source: ProductListSource) {
  const categoryNames = useCategoryNames()

  const selectProducts = useCallback(
    (response: ApiListResponse<ProductDto>) => mapProducts(response, categoryNames),
    [categoryNames],
  )

  const queryKey =
    source.mode === 'search'
      ? queryKeys.products.search(source.params)
      : queryKeys.products.list(source.params)

  return useQuery({
    queryKey,
    queryFn: () => requestProducts(source),
    select: selectProducts,
    placeholderData: keepPreviousData,
  })
}
