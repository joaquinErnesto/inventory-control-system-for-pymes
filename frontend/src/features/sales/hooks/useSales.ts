import { useCallback } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  queryKeys,
  type SaleListParams,
} from '../../../shared/api/queryKeys'
import type { ApiListResponse } from '../../../shared/types/api'
import { mapSaleHistory } from '../mappers'
import { fetchSales } from '../services/salesService'
import type { SaleListDto } from '../types'

/**
 * `FR-SALES-08`: paginated history from `GET /sales`. The backend joins the
 * customer and cashier names (B3), and the previous page is kept while the
 * next one loads so the table never collapses.
 */
export function useSales(params: SaleListParams) {
  const selectSales = useCallback(
    (response: ApiListResponse<SaleListDto>) => mapSaleHistory(response),
    [],
  )

  return useQuery({
    queryKey: queryKeys.sales.list(params),
    queryFn: () => fetchSales(params),
    select: selectSales,
    placeholderData: keepPreviousData,
  })
}
