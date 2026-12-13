import { useCallback } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  queryKeys,
  type SortedListParams,
} from '../../../shared/api/queryKeys'
import type { ApiListResponse } from '../../../shared/types/api'
import { mapSaleHistory } from '../mappers'
import { fetchSales } from '../services/salesService'
import type { SaleCatalogNames, SaleListDto } from '../types'

/**
 * `FR-SALES-08`: paginated history from `GET /sales`. Names are resolved by
 * the mapper with the catalogs, and the previous page is kept while the next
 * one loads so the table never collapses.
 */
export function useSales(params: SortedListParams, names: SaleCatalogNames) {
  const selectSales = useCallback(
    (response: ApiListResponse<SaleListDto>) => mapSaleHistory(response, names),
    [names],
  )

  return useQuery({
    queryKey: queryKeys.sales.list(params),
    queryFn: () => fetchSales(params),
    select: selectSales,
    placeholderData: keepPreviousData,
  })
}
