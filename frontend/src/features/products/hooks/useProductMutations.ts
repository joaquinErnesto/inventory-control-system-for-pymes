import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { invalidateForMutation } from '../../../shared/api/invalidation'
import { queryKeys } from '../../../shared/api/queryKeys'
import {
  createProduct,
  deleteProduct,
  fetchProduct,
  updateProduct,
} from '../services/productsService'
import type { ProductPayload } from '../types'

export function useProduct(id: number | null) {
  return useQuery({
    queryKey: queryKeys.products.detail(id ?? 0),
    queryFn: () => fetchProduct(id ?? 0),
    enabled: id !== null,
  })
}

function useInvalidateProducts() {
  const queryClient = useQueryClient()

  return function invalidateProducts() {
    void invalidateForMutation(queryClient, 'product')
  }
}

export function useCreateProduct() {
  const invalidateProducts = useInvalidateProducts()

  return useMutation({
    mutationFn: (payload: ProductPayload) => createProduct(payload),
    onSuccess: invalidateProducts,
  })
}

export function useUpdateProduct() {
  const invalidateProducts = useInvalidateProducts()

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: ProductPayload }) =>
      updateProduct(id, payload),
    onSuccess: invalidateProducts,
  })
}

export function useDeleteProduct() {
  const invalidateProducts = useInvalidateProducts()

  return useMutation({
    mutationFn: (id: number) => deleteProduct(id),
    onSuccess: invalidateProducts,
  })
}
