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
    // B7: `GET /categories` does not expose a product count yet.
    productsLabel: '—',
  }))
}

export function mapCategoryToForm(category: CategoryDto): CategoryFormValues {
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
