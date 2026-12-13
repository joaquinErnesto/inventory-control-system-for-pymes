import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  queryKeys,
  type SortedListParams,
} from '../../../shared/api/queryKeys'
import { useAuth } from '../../../shared/auth/useAuth'
import { LOSS_CATALOG_LIMIT, LOSS_CATALOG_STALE_TIME } from '../constants'
import {
  fetchLossBatchCatalog,
  fetchLossProductCatalog,
  fetchLossUserCatalog,
} from '../services/lossesService'
import type { LossCatalogNames } from '../types'

const PRODUCT_CATALOG_PARAMS: SortedListParams = {
  skip: 0,
  limit: LOSS_CATALOG_LIMIT,
  sort: 'name',
  order: 'asc',
}

const BATCH_CATALOG_PARAMS: SortedListParams = {
  skip: 0,
  limit: LOSS_CATALOG_LIMIT,
  sort: 'received_date',
  order: 'desc',
}

const USER_CATALOG_PARAMS: SortedListParams = {
  skip: 0,
  limit: LOSS_CATALOG_LIMIT,
  sort: 'username',
  order: 'asc',
}

/**
 * `FR-LOSS-06`: B3 names for the list. Batches carry `product_id`, so the
 * product name is resolved without a call per row. `GET /users` is admin-only:
 * the employee knows their own name from `useAuth()` and the rest render `—`.
 */
export function useLossCatalogs() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'

  const products = useQuery({
    queryKey: queryKeys.products.list(PRODUCT_CATALOG_PARAMS),
    queryFn: () => fetchLossProductCatalog(PRODUCT_CATALOG_PARAMS),
    staleTime: LOSS_CATALOG_STALE_TIME,
  })

  const batches = useQuery({
    queryKey: queryKeys.batches.list(BATCH_CATALOG_PARAMS),
    queryFn: () => fetchLossBatchCatalog(BATCH_CATALOG_PARAMS),
    staleTime: LOSS_CATALOG_STALE_TIME,
  })

  const users = useQuery({
    queryKey: queryKeys.users.list(USER_CATALOG_PARAMS),
    queryFn: () => fetchLossUserCatalog(USER_CATALOG_PARAMS),
    enabled: isAdmin,
    staleTime: LOSS_CATALOG_STALE_TIME,
  })

  const productNames = useMemo(
    () =>
      new Map<number, string>(
        (products.data?.data ?? []).map(
          (product) => [product.id, product.name] as const,
        ),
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

  const batchProducts = useMemo(() => {
    const productsByBatch = new Map<number, number>()

    for (const batch of batches.data?.data ?? []) {
      productsByBatch.set(batch.id, batch.product_id)
    }

    return productsByBatch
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

  const names = useMemo<LossCatalogNames>(
    () => ({ productNames, batchNumbers, batchProducts, userNames }),
    [productNames, batchNumbers, batchProducts, userNames],
  )

  return {
    names,
    catalogsUnavailable: products.isError || batches.isError,
    usersUnavailable: isAdmin && users.isError,
  }
}
