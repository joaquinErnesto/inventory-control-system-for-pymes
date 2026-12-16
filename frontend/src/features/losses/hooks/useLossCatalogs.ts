import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  queryKeys,
  type SortedListParams,
} from '../../../shared/api/queryKeys'
import { useAuth } from '../../../shared/auth/useAuth'
import { LOSS_CATALOG_LIMIT, LOSS_CATALOG_STALE_TIME } from '../constants'
import {
  fetchLossProductCatalog,
  fetchLossUserCatalog,
} from '../services/lossesService'
import type {
  LossFilterProductOption,
  LossFilterUserOption,
} from '../types'

const PRODUCT_CATALOG_PARAMS: SortedListParams = {
  skip: 0,
  limit: LOSS_CATALOG_LIMIT,
  sort: 'name',
  order: 'asc',
}

const USER_CATALOG_PARAMS: SortedListParams = {
  skip: 0,
  limit: LOSS_CATALOG_LIMIT,
  sort: 'username',
  order: 'asc',
}

/**
 * `FR-LOSS-06`: `B5` filter options from the real catalogs. The list rows get
 * their display names joined from `GET /losses` (B3), so no batch catalog or
 * lookup map is needed here. `GET /users` is admin-only because only
 * administrators can filter by user.
 */
export function useLossCatalogs() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'

  const products = useQuery({
    queryKey: queryKeys.products.list(PRODUCT_CATALOG_PARAMS),
    queryFn: () => fetchLossProductCatalog(PRODUCT_CATALOG_PARAMS),
    staleTime: LOSS_CATALOG_STALE_TIME,
  })

  const users = useQuery({
    queryKey: queryKeys.users.list(USER_CATALOG_PARAMS),
    queryFn: () => fetchLossUserCatalog(USER_CATALOG_PARAMS),
    enabled: isAdmin,
    staleTime: LOSS_CATALOG_STALE_TIME,
  })

  const productOptions = useMemo<LossFilterProductOption[]>(
    () =>
      (products.data?.data ?? []).map((product) => ({
        id: product.id,
        label: product.name,
      })),
    [products.data],
  )

  const userOptions = useMemo<LossFilterUserOption[]>(
    () =>
      (users.data?.data ?? []).map((catalogUser) => ({
        id: catalogUser.id,
        label: catalogUser.username,
      })),
    [users.data],
  )

  return {
    productOptions,
    userOptions,
    catalogsUnavailable: products.isError,
    usersUnavailable: isAdmin && users.isError,
  }
}
