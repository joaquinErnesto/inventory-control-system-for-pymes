import { http } from '../../../shared/api/http'
import type {
  BatchListParams,
  SearchParams,
  SortedListParams,
} from '../../../shared/api/queryKeys'
import type {
  ApiListResponse,
  ApiSuccessResponse,
} from '../../../shared/types/api'
import type {
  LossBatchCatalogDto,
  LossBatchDto,
  LossCatalogItemDto,
  LossLogDto,
  LossPayload,
  LossProductDto,
  LossUserCatalogDto,
} from '../types'

/**
 * `FR-LOSS-01`: the backend scopes the list by role, so the employee only
 * receives their own losses without sending a `user_id`.
 */
export async function fetchLosses(
  params: SortedListParams,
): Promise<ApiListResponse<LossLogDto>> {
  const { data } = await http.get<ApiListResponse<LossLogDto>>('/losses/', {
    params,
  })

  return data
}

/**
 * `FR-LOSS-02`: registers the loss with the exact backend contract. The
 * backend deducts the stock and writes the ledger transaction.
 */
export async function createLoss(payload: LossPayload): Promise<LossLogDto> {
  const { data } = await http.post<ApiSuccessResponse<LossLogDto>>(
    '/losses/',
    payload,
  )

  return data.data
}

/**
 * `FR-LOSS-02`: server-side product search for the form. The losses feature
 * does not import the inventory feature, so it queries the endpoint here.
 */
export async function searchLossProducts(
  params: SearchParams,
): Promise<ApiListResponse<LossProductDto>> {
  const { data } = await http.get<ApiListResponse<LossProductDto>>(
    '/products/search/',
    { params },
  )

  return data
}

/**
 * `FR-LOSS-02`: batches of the selected product. `has_stock=true` keeps only
 * the batches where a loss can actually be registered.
 */
export async function fetchLossBatches(
  params: BatchListParams,
): Promise<ApiListResponse<LossBatchDto>> {
  const { data } = await http.get<ApiListResponse<LossBatchDto>>('/batches/', {
    params,
  })

  return data
}

/**
 * `FR-LOSS-06`: B3 catalogs. Products and batches are available to every
 * authenticated user; `GET /users` is admin-only.
 */
export async function fetchLossProductCatalog(
  params: SortedListParams,
): Promise<ApiListResponse<LossCatalogItemDto>> {
  const { data } = await http.get<ApiListResponse<LossCatalogItemDto>>(
    '/products/',
    { params },
  )

  return data
}

export async function fetchLossBatchCatalog(
  params: SortedListParams,
): Promise<ApiListResponse<LossBatchCatalogDto>> {
  const { data } = await http.get<ApiListResponse<LossBatchCatalogDto>>(
    '/batches/',
    { params },
  )

  return data
}

export async function fetchLossUserCatalog(
  params: SortedListParams,
): Promise<ApiListResponse<LossUserCatalogDto>> {
  const { data } = await http.get<ApiListResponse<LossUserCatalogDto>>(
    '/users/',
    { params },
  )

  return data
}
