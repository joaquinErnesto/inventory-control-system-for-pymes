import {
  TRANSACTION_TYPE_LABELS,
  UNIT_LABELS,
  type TransactionTypeValue,
} from '../../shared/constants/enums'
import { formatDateTime } from '../../shared/lib/dates'
import { formatCount } from '../../shared/lib/counts'
import { formatMoney } from '../../shared/lib/money'
import { mapPage, type PageModel } from '../../shared/lib/pagination'
import type { ApiListResponse, ApiSuccessResponse } from '../../shared/types/api'
import type {
  CategoryDto,
  ProductDto,
  ProductFormValues,
  ProductMovementDto,
  ProductMovementRow,
  ProductPayload,
  ProductRow,
} from './types'

export function mapProducts(
  response: ApiListResponse<ProductDto>,
  categoryNames: ReadonlyMap<number, string> = new Map(),
): PageModel<ProductRow> {
  return mapPage(response, (product) => ({
    id: product.id,
    name: product.name,
    sku: product.sku_or_barcode,
    categoryName: categoryNames.get(product.category_id) ?? null,
    unitLabel: UNIT_LABELS[product.unit_of_measure] ?? '—',
    price: formatMoney(product.base_price),
    // D-05/B1: stock arrives derived from the product's batches.
    stock: formatCount(product.stock),
    minStockThreshold: Number.isFinite(product.min_stock_threshold)
      ? product.min_stock_threshold
      : null,
    isActive: typeof product.is_active === 'boolean' ? product.is_active : null,
    statusLabel:
      typeof product.is_active === 'boolean'
        ? product.is_active
          ? 'Activo'
          : 'Inactivo'
        : '—',
  }))
}

export function mapCategoryNames(
  response: ApiSuccessResponse<CategoryDto[]>,
): Map<number, string> {
  return new Map(response.data.map((category) => [category.id, category.name]))
}

export function mapProductToForm(product: ProductDto): ProductFormValues {
  return {
    name: product.name,
    category_id: String(product.category_id),
    description: product.description ?? '',
    sku_or_barcode: product.sku_or_barcode ?? '',
    unit_of_measure: product.unit_of_measure,
    base_price: product.base_price,
    min_stock_threshold: String(product.min_stock_threshold),
    is_active: product.is_active,
  }
}

export function mapProductFormToPayload(
  values: ProductFormValues,
): ProductPayload {
  return {
    name: values.name.trim(),
    category_id: Number.parseInt(values.category_id, 10),
    description: values.description.trim() || null,
    sku_or_barcode: values.sku_or_barcode.trim() || null,
    unit_of_measure: values.unit_of_measure,
    base_price: values.base_price.trim(),
    min_stock_threshold: Number.parseInt(values.min_stock_threshold, 10),
    is_active: values.is_active,
  }
}

export function mapProductMovements(
  response: ApiListResponse<ProductMovementDto>,
): PageModel<ProductMovementRow> {
  return mapPage(response, (movement) => ({
    id: movement.id,
    performedAt: formatDateTime(movement.performed_at),
    typeLabel:
      TRANSACTION_TYPE_LABELS[movement.transaction_type as TransactionTypeValue] ??
      '—',
    quantity: movement.quantity_changed,
    // B3: the backend joins batch number and username into the response.
    batchLabel: movement.batch_number?.trim() || '—',
    userLabel: movement.username?.trim() || '—',
    notes: movement.notes,
  }))
}
