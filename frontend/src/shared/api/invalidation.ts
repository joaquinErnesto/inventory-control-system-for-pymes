import type { QueryClient } from '@tanstack/react-query'
import { queryKeys } from './queryKeys'

export type MutationResource =
  | 'product'
  | 'category'
  | 'supplier'
  | 'customer'
  | 'batch'
  | 'sale'
  | 'loss'
  | 'user'

export const invalidationTable = {
  product: [queryKeys.products.all, queryKeys.reports.all],
  category: [queryKeys.categories.all, queryKeys.products.all],
  supplier: [queryKeys.suppliers.all, queryKeys.batches.all],
  customer: [queryKeys.customers.all, queryKeys.sales.all, queryKeys.reports.all],
  batch: [
    queryKeys.batches.all,
    queryKeys.products.all,
    queryKeys.movements.all,
    queryKeys.reports.all,
  ],
  sale: [
    queryKeys.sales.all,
    queryKeys.batches.all,
    queryKeys.products.all,
    queryKeys.movements.all,
    queryKeys.reports.all,
  ],
  loss: [
    queryKeys.losses.all,
    queryKeys.batches.all,
    queryKeys.products.all,
    queryKeys.movements.all,
    queryKeys.reports.all,
  ],
  user: [queryKeys.users.all, queryKeys.movements.all, queryKeys.sales.all],
} as const satisfies Record<MutationResource, readonly (readonly unknown[])[]>

export async function invalidateForMutation(
  queryClient: QueryClient,
  resource: MutationResource,
): Promise<void> {
  await Promise.all(
    invalidationTable[resource].map((queryKey) =>
      queryClient.invalidateQueries({ queryKey }),
    ),
  )
}
