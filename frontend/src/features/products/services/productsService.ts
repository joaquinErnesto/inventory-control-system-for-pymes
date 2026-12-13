import { http } from '../../../shared/api/http'
import type {
  MovementListParams,
  SearchParams,
  SortedListParams,
} from '../../../shared/api/queryKeys'
import type {
  ApiListResponse,
  ApiSuccessResponse,
} from '../../../shared/types/api'
import type {
  CategoryDto,
  ProductDto,
  ProductMovementDto,
  ProductPayload,
} from '../types'

export async function fetchProducts(
  params: SortedListParams,
): Promise<ApiListResponse<ProductDto>> {
  const { data } = await http.get<ApiListResponse<ProductDto>>('/products/', {
    params,
  })

  return data
}

export async function searchProducts(
  params: SearchParams,
): Promise<ApiListResponse<ProductDto>> {
  const { data } = await http.get<ApiListResponse<ProductDto>>(
    '/products/search/',
    { params },
  )

  return data
}

export async function fetchProduct(id: number): Promise<ProductDto> {
  const { data } = await http.get<ApiSuccessResponse<ProductDto>>(
    `/products/${id}`,
  )

  return data.data
}

export async function createProduct(
  payload: ProductPayload,
): Promise<ProductDto> {
  const { data } = await http.post<ApiSuccessResponse<ProductDto>>(
    '/products/',
    payload,
  )

  return data.data
}

export async function updateProduct(
  id: number,
  payload: ProductPayload,
): Promise<ProductDto> {
  const { data } = await http.put<ApiSuccessResponse<ProductDto>>(
    `/products/${id}`,
    payload,
  )

  return data.data
}

export async function deleteProduct(id: number): Promise<void> {
  await http.delete(`/products/${id}`)
}

export async function fetchCategories(
  params: SortedListParams,
): Promise<ApiListResponse<CategoryDto>> {
  const { data } = await http.get<ApiListResponse<CategoryDto>>('/categories/', {
    params,
  })

  return data
}

export async function fetchCategory(id: number): Promise<CategoryDto> {
  const { data } = await http.get<ApiSuccessResponse<CategoryDto>>(
    `/categories/${id}`,
  )

  return data.data
}

export async function fetchProductMovements(
  params: MovementListParams,
): Promise<ApiListResponse<ProductMovementDto>> {
  const { data } = await http.get<ApiListResponse<ProductMovementDto>>(
    '/inventory-transactions/',
    { params },
  )

  return data
}
