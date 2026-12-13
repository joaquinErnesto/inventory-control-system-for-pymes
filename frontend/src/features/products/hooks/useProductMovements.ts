import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  queryKeys,
  type MovementListParams,
} from '../../../shared/api/queryKeys'
import { mapProductMovements } from '../mappers'
import { fetchProductMovements } from '../services/productsService'

export const PRODUCT_MOVEMENTS_PAGE_SIZE = 8

function movementParams(
  productId: number | null,
  page: number,
): MovementListParams {
  return {
    product_id: productId ?? 0,
    skip: (page - 1) * PRODUCT_MOVEMENTS_PAGE_SIZE,
    limit: PRODUCT_MOVEMENTS_PAGE_SIZE,
    sort: 'performed_at',
    order: 'desc',
  }
}

export function useProductMovements(productId: number | null, page: number) {
  const params = movementParams(productId, page)

  return useQuery({
    queryKey: queryKeys.movements.list(params),
    queryFn: () => fetchProductMovements(params),
    select: mapProductMovements,
    enabled: productId !== null,
    placeholderData: keepPreviousData,
  })
}
