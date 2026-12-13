import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { queryKeys, type SortedListParams } from '../../../shared/api/queryKeys'
import { mapCategoryNames } from '../mappers'
import { fetchCategories, fetchCategory } from '../services/productsService'

const CATEGORY_LOOKUP_PARAMS: SortedListParams = {
  skip: 0,
  limit: 100,
  sort: 'name',
  order: 'asc',
}

const EMPTY_CATEGORY_NAMES: ReadonlyMap<number, string> = new Map()

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories.list(CATEGORY_LOOKUP_PARAMS),
    queryFn: () => fetchCategories(CATEGORY_LOOKUP_PARAMS),
    staleTime: 5 * 60 * 1000,
  })
}

export function useCategoryNames(): ReadonlyMap<number, string> {
  const { data } = useCategories()

  return useMemo(
    () => (data ? mapCategoryNames(data) : EMPTY_CATEGORY_NAMES),
    [data],
  )
}

export function useCategory(id: number | null) {
  return useQuery({
    queryKey: queryKeys.categories.detail(id ?? 0),
    queryFn: () => fetchCategory(id ?? 0),
    enabled: id !== null,
    staleTime: 5 * 60 * 1000,
  })
}
