import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  queryKeys,
  type SortedListParams,
} from '../../../shared/api/queryKeys'
import { SALE_CATALOG_LIMIT, SALE_CATALOG_STALE_TIME } from '../constants'
import { fetchSaleCustomerCatalog } from '../services/salesService'
import type { SaleCustomerOption } from '../types'

const CUSTOMER_CATALOG_PARAMS: SortedListParams = {
  skip: 0,
  limit: SALE_CATALOG_LIMIT,
  sort: 'name',
  order: 'asc',
}

/**
 * `FR-SALES-08` + B5: customer options for the filter bar. Display names for
 * the history rows come joined from `GET /sales` (B3), so no user catalog is
 * requested here.
 */
export function useSaleCatalogs() {
  const customers = useQuery({
    queryKey: queryKeys.customers.list(CUSTOMER_CATALOG_PARAMS),
    queryFn: () => fetchSaleCustomerCatalog(CUSTOMER_CATALOG_PARAMS),
    staleTime: SALE_CATALOG_STALE_TIME,
  })

  const customerOptions = useMemo<SaleCustomerOption[]>(
    () =>
      (customers.data?.data ?? []).map((customer) => ({
        id: customer.id,
        label: customer.name,
      })),
    [customers.data],
  )

  return {
    customerOptions,
    customersUnavailable: customers.isError,
  }
}
