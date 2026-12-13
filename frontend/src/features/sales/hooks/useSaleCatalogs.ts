import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  queryKeys,
  type SortedListParams,
} from '../../../shared/api/queryKeys'
import { useAuth } from '../../../shared/auth/useAuth'
import { SALE_CATALOG_LIMIT, SALE_CATALOG_STALE_TIME } from '../constants'
import {
  fetchSaleCustomerCatalog,
  fetchSaleUserCatalog,
} from '../services/salesService'
import type { SaleCatalogNames } from '../types'

const CUSTOMER_CATALOG_PARAMS: SortedListParams = {
  skip: 0,
  limit: SALE_CATALOG_LIMIT,
  sort: 'name',
  order: 'asc',
}

const USER_CATALOG_PARAMS: SortedListParams = {
  skip: 0,
  limit: SALE_CATALOG_LIMIT,
  sort: 'username',
  order: 'asc',
}

/**
 * `FR-SALES-08`: B3 names for the history. `GET /customers` is available to
 * every authenticated user; `GET /users` is admin-only, so the employee only
 * knows their own name and falls back to the ID for the rest. No name is
 * invented when a catalog is missing.
 */
export function useSaleCatalogs() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'

  const customers = useQuery({
    queryKey: queryKeys.customers.list(CUSTOMER_CATALOG_PARAMS),
    queryFn: () => fetchSaleCustomerCatalog(CUSTOMER_CATALOG_PARAMS),
    staleTime: SALE_CATALOG_STALE_TIME,
  })

  const users = useQuery({
    queryKey: queryKeys.users.list(USER_CATALOG_PARAMS),
    queryFn: () => fetchSaleUserCatalog(USER_CATALOG_PARAMS),
    enabled: isAdmin,
    staleTime: SALE_CATALOG_STALE_TIME,
  })

  const customerNames = useMemo(
    () =>
      new Map<number, string>(
        (customers.data?.data ?? []).map(
          (customer) => [customer.id, customer.name] as const,
        ),
      ),
    [customers.data],
  )

  const userNames = useMemo(() => {
    const labels = new Map<number, string>()

    for (const catalogUser of users.data?.data ?? []) {
      labels.set(catalogUser.id, catalogUser.username)
    }

    if (user) {
      labels.set(user.id, user.username)
    }

    return labels
  }, [users.data, user])

  const names = useMemo<SaleCatalogNames>(
    () => ({ customerNames, userNames }),
    [customerNames, userNames],
  )

  return {
    names,
    customersUnavailable: customers.isError,
    usersUnavailable: isAdmin && users.isError,
  }
}
