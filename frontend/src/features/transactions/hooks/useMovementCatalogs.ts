import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  queryKeys,
  type SortedListParams,
} from '../../../shared/api/queryKeys'
import { useAuth } from '../../../shared/auth/useAuth'
import {
  MOVEMENT_CATALOG_LIMIT,
  MOVEMENT_CATALOG_STALE_TIME,
} from '../constants'
import {
  fetchMovementBatchCatalog,
  fetchMovementProductCatalog,
  fetchMovementUserCatalog,
} from '../services/transactionsService'
import type { CatalogOption } from '../types'

const PRODUCT_CATALOG_PARAMS: SortedListParams = {
  skip: 0,
  limit: MOVEMENT_CATALOG_LIMIT,
  sort: 'name',
  order: 'asc',
}

const BATCH_CATALOG_PARAMS: SortedListParams = {
  skip: 0,
  limit: MOVEMENT_CATALOG_LIMIT,
  sort: 'received_date',
  order: 'desc',
}

const USER_CATALOG_PARAMS: SortedListParams = {
  skip: 0,
  limit: MOVEMENT_CATALOG_LIMIT,
  sort: 'username',
  order: 'asc',
}

/**
 * FR-MOV-03: product, batch and user names are resolved with the real
 * catalogs. The employee never requests `GET /users`; their own name comes
 * from `useAuth()` and the backend already scopes their movements.
 */
export function useMovementCatalogs() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'

  const products = useQuery({
    queryKey: queryKeys.products.list(PRODUCT_CATALOG_PARAMS),
    queryFn: () => fetchMovementProductCatalog(PRODUCT_CATALOG_PARAMS),
    staleTime: MOVEMENT_CATALOG_STALE_TIME,
  })

  const batches = useQuery({
    queryKey: queryKeys.batches.list(BATCH_CATALOG_PARAMS),
    queryFn: () => fetchMovementBatchCatalog(BATCH_CATALOG_PARAMS),
    staleTime: MOVEMENT_CATALOG_STALE_TIME,
  })

  const users = useQuery({
    queryKey: queryKeys.users.list(USER_CATALOG_PARAMS),
    queryFn: () => fetchMovementUserCatalog(USER_CATALOG_PARAMS),
    enabled: isAdmin,
    staleTime: MOVEMENT_CATALOG_STALE_TIME,
  })

  const productOptions = useMemo<CatalogOption[]>(
    () =>
      (products.data?.data ?? []).map((product) => ({
        id: String(product.id),
        label: product.name,
      })),
    [products.data],
  )

  const batchOptions = useMemo<CatalogOption[]>(
    () =>
      (batches.data?.data ?? []).map((batch) => ({
        id: String(batch.id),
        label: batch.batch_number ?? `Lote #${batch.id}`,
      })),
    [batches.data],
  )

  const userOptions = useMemo<CatalogOption[]>(
    () =>
      (users.data?.data ?? []).map((catalogUser) => ({
        id: String(catalogUser.id),
        label: catalogUser.username,
      })),
    [users.data],
  )

  const productNames = useMemo(
    () =>
      new Map<number, string>(
        (products.data?.data ?? []).map((product) => [product.id, product.name]),
      ),
    [products.data],
  )

  const batchNumbers = useMemo(() => {
    const labels = new Map<number, string>()

    for (const batch of batches.data?.data ?? []) {
      if (batch.batch_number) {
        labels.set(batch.id, batch.batch_number)
      }
    }

    return labels
  }, [batches.data])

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

  return {
    productOptions,
    batchOptions,
    userOptions,
    productNames,
    batchNumbers,
    userNames,
    canFilterByUser: isAdmin,
    productFilterUnavailable: products.isError,
    batchFilterUnavailable: batches.isError,
    userFilterUnavailable: isAdmin && users.isError,
  }
}
