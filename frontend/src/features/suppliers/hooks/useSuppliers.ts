import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { invalidateForMutation } from '../../../shared/api/invalidation'
import {
  queryKeys,
  type SearchParams,
  type SortedListParams,
} from '../../../shared/api/queryKeys'
import { mapSuppliers, mapSupplierFormToPayload } from '../mappers'
import {
  createSupplier,
  deleteSupplier,
  fetchSuppliers,
  searchSuppliers,
  updateSupplier,
} from '../services/suppliersService'
import type { SupplierFormValues } from '../types'

export type SupplierListSource =
  | { mode: 'list'; params: SortedListParams }
  | { mode: 'search'; params: SearchParams }

function requestSuppliers(source: SupplierListSource) {
  return source.mode === 'search'
    ? searchSuppliers(source.params)
    : fetchSuppliers(source.params)
}

export function useSuppliers(source: SupplierListSource) {
  const queryKey =
    source.mode === 'search'
      ? queryKeys.suppliers.search(source.params)
      : queryKeys.suppliers.list(source.params)

  return useQuery({
    queryKey,
    queryFn: () => requestSuppliers(source),
    select: mapSuppliers,
    placeholderData: keepPreviousData,
  })
}

function useInvalidateSuppliers() {
  const queryClient = useQueryClient()

  return function invalidateSuppliers() {
    void invalidateForMutation(queryClient, 'supplier')
  }
}

export function useCreateSupplier() {
  const invalidateSuppliers = useInvalidateSuppliers()

  return useMutation({
    mutationFn: (values: SupplierFormValues) =>
      createSupplier(mapSupplierFormToPayload(values)),
    onSuccess: invalidateSuppliers,
  })
}

export function useUpdateSupplier() {
  const invalidateSuppliers = useInvalidateSuppliers()

  return useMutation({
    mutationFn: ({ id, values }: { id: number; values: SupplierFormValues }) =>
      updateSupplier(id, mapSupplierFormToPayload(values)),
    onSuccess: invalidateSuppliers,
  })
}

export function useDeleteSupplier() {
  const invalidateSuppliers = useInvalidateSuppliers()

  return useMutation({
    mutationFn: (id: number) => deleteSupplier(id),
    onSuccess: invalidateSuppliers,
  })
}
