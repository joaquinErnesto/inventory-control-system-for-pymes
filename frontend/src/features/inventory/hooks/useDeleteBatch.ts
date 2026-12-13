import { useMutation, useQueryClient } from '@tanstack/react-query'
import { invalidateForMutation } from '../../../shared/api/invalidation'
import { deleteBatch } from '../services/inventoryService'

/**
 * FR-INV-08: deletion is admin-only in the backend and invalidates the same
 * resources as a reception, because removing a batch changes stock.
 */
export function useDeleteBatch() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => deleteBatch(id),
    onSuccess: () => invalidateForMutation(queryClient, 'batch'),
  })
}
