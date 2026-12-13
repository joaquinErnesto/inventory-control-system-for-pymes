import { http } from '../../../shared/api/http'
import type {
  SearchParams,
  SortedListParams,
} from '../../../shared/api/queryKeys'
import type {
  ApiListResponse,
  ApiSuccessResponse,
} from '../../../shared/types/api'
import type {
  BatchAuditDto,
  CatalogItemDto,
  InventoryBatchDto,
  InventoryBatchPayload,
  NamedEntityDto,
  ProductSearchDto,
  SupplierSearchDto,
} from '../types'

export async function fetchBatches(
  params: SortedListParams,
): Promise<ApiListResponse<InventoryBatchDto>> {
  const { data } = await http.get<ApiListResponse<InventoryBatchDto>>(
    '/batches/',
    { params },
  )

  return data
}

export async function fetchBatch(id: number): Promise<InventoryBatchDto> {
  const { data } = await http.get<ApiSuccessResponse<InventoryBatchDto>>(
    `/batches/${id}`,
  )

  return data.data
}

export async function fetchProductById(id: number): Promise<NamedEntityDto> {
  const { data } = await http.get<ApiSuccessResponse<NamedEntityDto>>(
    `/products/${id}`,
  )

  return data.data
}

export async function fetchSupplierById(id: number): Promise<NamedEntityDto> {
  const { data } = await http.get<ApiSuccessResponse<NamedEntityDto>>(
    `/suppliers/${id}`,
  )

  return data.data
}

export async function fetchBatchAudit(
  batchId: number,
): Promise<BatchAuditDto> {
  const { data } = await http.get<ApiSuccessResponse<BatchAuditDto>>(
    `/reports/batch-audit/${batchId}`,
  )

  return data.data
}

export async function fetchProductCatalog(
  params: SortedListParams,
): Promise<ApiListResponse<CatalogItemDto>> {
  const { data } = await http.get<ApiListResponse<CatalogItemDto>>('/products/', {
    params,
  })

  return data
}

export async function fetchSupplierCatalog(
  params: SortedListParams,
): Promise<ApiListResponse<CatalogItemDto>> {
  const { data } = await http.get<ApiListResponse<CatalogItemDto>>(
    '/suppliers/',
    { params },
  )

  return data
}

export async function searchProductsCatalog(
  params: SearchParams,
): Promise<ApiListResponse<ProductSearchDto>> {
  const { data } = await http.get<ApiListResponse<ProductSearchDto>>(
    '/products/search/',
    { params },
  )

  return data
}

export async function searchSuppliersCatalog(
  params: SearchParams,
): Promise<ApiListResponse<SupplierSearchDto>> {
  const { data } = await http.get<ApiListResponse<SupplierSearchDto>>(
    '/suppliers/search/',
    { params },
  )

  return data
}

export async function createBatch(
  payload: InventoryBatchPayload,
): Promise<InventoryBatchDto> {
  const { data } = await http.post<ApiSuccessResponse<InventoryBatchDto>>(
    '/batches/',
    payload,
  )

  return data.data
}

export async function deleteBatch(id: number): Promise<void> {
  await http.delete(`/batches/${id}`)
}
