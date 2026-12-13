import { useMutation, useQueryClient } from '@tanstack/react-query'
import { invalidateForMutation } from '../../../shared/api/invalidation'
import { createSale } from '../services/salesService'
import type { SalePayload } from '../types'

/**
 * `FR-SALES-04`: submits the sale. A successful sale changes stock, so the
 * same resources as `FR-SALES-05` are invalidated; navigation belongs to the
 * checkout flow.
 */
export function useCreateSale() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: SalePayload) => createSale(payload),
    onSuccess: () => invalidateForMutation(queryClient, 'sale'),
  })
}
