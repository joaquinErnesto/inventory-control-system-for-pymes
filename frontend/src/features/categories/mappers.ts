import { formatCount } from '../../shared/lib/counts'
import { mapPage, type PageModel } from '../../shared/lib/pagination'
import type { ApiListResponse } from '../../shared/types/api'
import type {
  CategoryDto,
  CategoryFormValues,
  CategoryPayload,
  CategoryRow,
} from './types'

export function mapCategories(
  response: ApiListResponse<CategoryDto>,
): PageModel<CategoryRow> {
  return mapPage(response, (category) => ({
    id: category.id,
    name: category.name,
    description: category.description?.trim() || null,
    productsLabel: formatCount(category.product_count),
  }))
}

export function mapCategoryToForm(
  category: Pick<CategoryDto, 'name' | 'description'>,
): CategoryFormValues {
  return {
    name: category.name,
    description: category.description ?? '',
  }
}

export function mapCategoryFormToPayload(
  values: CategoryFormValues,
): CategoryPayload {
  return {
    name: values.name.trim(),
    description: values.description.trim() || null,
  }
}
