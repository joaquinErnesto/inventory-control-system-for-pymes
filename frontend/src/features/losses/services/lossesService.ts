import { http } from '../../../shared/api/http'
import type {
  BatchListParams,
  LossListParams,
  SearchParams,
  SortedListParams,
} from '../../../shared/api/queryKeys'
import type {
  ApiListResponse,
  ApiSuccessResponse,
} from '../../../shared/types/api'
import type {
  LossBatchDto,
  LossCatalogItemDto,
  LossLogDto,
  LossPayload,
  LossProductDto,
  LossUserCatalogDto,
} from '../types'

/**
 * `FR-LOSS-01`: the backend scopes the list by role, so the employee only
 * receives their own losses without sending a `user_id`. `B5`: the server also
 * filters by product, reason, user (administrators only) and date range.
 */
export async function fetchLosses(
  params: LossListParams,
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
 * `FR-LOSS-06`: `B5` filter catalogs. Products and users provide the filter
 * options; `GET /users` is admin-only because only admins filter by user.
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

export async function fetchLossUserCatalog(
  params: SortedListParams,
): Promise<ApiListResponse<LossUserCatalogDto>> {
  const { data } = await http.get<ApiListResponse<LossUserCatalogDto>>(
    '/users/',
    { params },
  )

  return data
}
