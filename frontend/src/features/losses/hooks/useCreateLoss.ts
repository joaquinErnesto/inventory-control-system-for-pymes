import { useMutation, useQueryClient } from '@tanstack/react-query'
import { invalidateForMutation } from '../../../shared/api/invalidation'
import { createLoss } from '../services/lossesService'
import type { LossPayload } from '../types'

/**
 * `FR-LOSS-02`: a loss deducts stock and writes a ledger entry, so the same
 * resources as the batch mutation are invalidated; navigation belongs to the
 * form.
 */
export function useCreateLoss() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: LossPayload) => createLoss(payload),
    onSuccess: () => invalidateForMutation(queryClient, 'loss'),
  })
}
