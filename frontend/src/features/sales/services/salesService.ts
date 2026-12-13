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
  PosProductDto,
  SaleCustomerCatalogDto,
  SaleDto,
  SaleListDto,
  SalePayload,
  SaleReceiptDto,
  SaleUserCatalogDto,
  SellableBatchDto,
} from '../types'

/**
 * `FR-SALES-01`: product search is always server-side.
 */
export async function searchPosProducts(
  params: SearchParams,
): Promise<ApiListResponse<PosProductDto>> {
  const { data } = await http.get<ApiListResponse<PosProductDto>>(
    '/products/search/',
    { params },
  )

  return data
}

/**
 * `FR-SALES-01`: sellable batches for the selected product. B2 is closed, so
 * the backend supports `product_id` and `has_stock`; the POS never filters a
 * page on the client.
 */
export async function fetchSellableBatches(
  params: BatchListParams,
): Promise<ApiListResponse<SellableBatchDto>> {
  const { data } = await http.get<ApiListResponse<SellableBatchDto>>(
    '/batches/',
    { params },
  )

  return data
}

/**
 * `FR-SALES-04`: creates the sale with the exact payload the backend expects.
 * The response includes the authoritative `total_amount` used by the receipt
 * (`FR-SALES-06`).
 */
export async function createSale(payload: SalePayload): Promise<SaleDto> {
  const { data } = await http.post<ApiSuccessResponse<SaleDto>>(
    '/sales/',
    payload,
  )

  return data.data
}

/**
 * `FR-SALES-08`: paginated sales history. The backend sorts by `sold_at` or
 * `total_amount` only; no filter parameter exists yet (B5).
 */
export async function fetchSales(
  params: SortedListParams,
): Promise<ApiListResponse<SaleListDto>> {
  const { data } = await http.get<ApiListResponse<SaleListDto>>('/sales/', {
    params,
  })

  return data
}

/**
 * `FR-SALES-06`: the receipt always reads `GET /sales/{id}` so customer,
 * cashier, items and totals are the backend's authoritative values.
 */
export async function fetchSaleReceipt(id: number): Promise<SaleReceiptDto> {
  const { data } = await http.get<ApiSuccessResponse<SaleReceiptDto>>(
    `/sales/${id}`,
  )

  return data.data
}

/**
 * `FR-SALES-08`: customer names for the history (B3). The sales feature does
 * not import the customers feature, so it queries the same endpoint here.
 */
export async function fetchSaleCustomerCatalog(
  params: SortedListParams,
): Promise<ApiListResponse<SaleCustomerCatalogDto>> {
  const { data } = await http.get<ApiListResponse<SaleCustomerCatalogDto>>(
    '/customers/',
    { params },
  )

  return data
}

/**
 * `FR-SALES-08`: cashier names for the history (B3). `GET /users` is
 * admin-only; the employee never calls this service.
 */
export async function fetchSaleUserCatalog(
  params: SortedListParams,
): Promise<ApiListResponse<SaleUserCatalogDto>> {
  const { data } = await http.get<ApiListResponse<SaleUserCatalogDto>>(
    '/users/',
    { params },
  )

  return data
}
