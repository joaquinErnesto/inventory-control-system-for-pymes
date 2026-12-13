import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { invalidateForMutation } from '../../../shared/api/invalidation'
import {
  queryKeys,
  type SortedListParams,
} from '../../../shared/api/queryKeys'
import {
  mapCategories,
  mapCategoryFormToPayload,
} from '../mappers'
import {
  createCategory,
  deleteCategory,
  fetchCategories,
  updateCategory,
} from '../services/categoriesService'
import type { CategoryFormValues } from '../types'

export function useCategoriesList(params: SortedListParams) {
  return useQuery({
    queryKey: queryKeys.categories.list(params),
    queryFn: () => fetchCategories(params),
    select: mapCategories,
    placeholderData: keepPreviousData,
  })
}

function useInvalidateCategories() {
  const queryClient = useQueryClient()

  return function invalidateCategories() {
    void invalidateForMutation(queryClient, 'category')
  }
}

export function useCreateCategory() {
  const invalidateCategories = useInvalidateCategories()

  return useMutation({
    mutationFn: (values: CategoryFormValues) =>
      createCategory(mapCategoryFormToPayload(values)),
    onSuccess: invalidateCategories,
  })
}

export function useUpdateCategory() {
  const invalidateCategories = useInvalidateCategories()

  return useMutation({
    mutationFn: ({ id, values }: { id: number; values: CategoryFormValues }) =>
      updateCategory(id, mapCategoryFormToPayload(values)),
    onSuccess: invalidateCategories,
  })
}

export function useDeleteCategory() {
  const invalidateCategories = useInvalidateCategories()

  return useMutation({
    mutationFn: (id: number) => deleteCategory(id),
    onSuccess: invalidateCategories,
  })
}
