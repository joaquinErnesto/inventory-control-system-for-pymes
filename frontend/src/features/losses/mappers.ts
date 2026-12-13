import { formatUnits } from '../../shared/lib/counts'
import { formatDate, formatDateTime } from '../../shared/lib/dates'
import { mapPage, type PageModel } from '../../shared/lib/pagination'
import {
  LOSS_REASON_LABELS,
  UNIT_LABELS,
  type LossReasonValue,
} from '../../shared/constants/enums'
import type { ApiListResponse } from '../../shared/types/api'
import { LOSS_REASONS } from './constants'
import type {
  LossBatchDto,
  LossBatchOption,
  LossCatalogNames,
  LossLogDto,
  LossProductDto,
  LossProductOption,
  LossRow,
  LossSummary,
} from './types'

export function lossReasonLabel(value: string): string {
  return Object.hasOwn(LOSS_REASON_LABELS, value)
    ? LOSS_REASON_LABELS[value as LossReasonValue]
    : '—'
}

/**
 * `FR-LOSS-01` + `FR-LOSS-06`: B3 names are resolved with the catalogs. A
 * missing product, batch number or user renders as `—`; no name is invented.
 */
export function mapLosses(
  response: ApiListResponse<LossLogDto>,
  names: LossCatalogNames,
): PageModel<LossRow> {
  return mapPage(response, (loss) => {
    const productId = names.batchProducts.get(loss.batch_id)

    return {
      id: loss.id,
      loggedAt: formatDateTime(loss.logged_at),
      productName:
        productId === undefined
          ? null
          : (names.productNames.get(productId) ?? null),
      batchLabel: names.batchNumbers.get(loss.batch_id) ?? null,
      quantity: loss.quantity_lost,
      quantityLabel: formatUnits(loss.quantity_lost),
      reasonValue: loss.reason,
      reason: lossReasonLabel(loss.reason),
      userName: names.userNames.get(loss.user_id) ?? null,
      notes: loss.notes?.trim() || null,
    }
  })
}

/**
 * `FR-LOSS-05`: replaces the "acta", the folio and the daily movements table,
 * which have no endpoint. Everything is computed from the loaded page plus the
 * real `pagination.total_items`; the copy states the page scope so the numbers
 * are never presented as a daily total.
 */
export function mapLossSummary(
  rows: readonly LossRow[],
  totalRecords: number,
): LossSummary {
  const counts = new Map<LossReasonValue, number>()
  let pageUnits = 0

  for (const row of rows) {
    counts.set(row.reasonValue, (counts.get(row.reasonValue) ?? 0) + 1)
    pageUnits += row.quantity
  }

  return {
    totalRecords,
    pageRecords: rows.length,
    pageUnits,
    reasonCounts: LOSS_REASONS.map((reason) => ({
      reason,
      label: lossReasonLabel(reason),
      count: counts.get(reason) ?? 0,
    })),
  }
}

/**
 * `FR-LOSS-02`: product search options for the form. No price or stock is
 * taken from the product; the batch owns the sellable stock.
 */
export function mapLossProducts(
  response: ApiListResponse<LossProductDto>,
): LossProductOption[] {
  return response.data.map((product) => {
    const unit = UNIT_LABELS[product.unit_of_measure] ?? null
    const detail = [product.sku_or_barcode?.trim() || null, unit]
      .filter((part): part is string => Boolean(part))
      .join(' · ')

    return {
      id: product.id,
      name: product.name,
      detail: detail || null,
    }
  })
}

/**
 * `FR-LOSS-02` + `FR-LOSS-04`: the batch options expose the real available
 * quantity, which is the cap the UI enforces before submitting.
 */
export function mapLossBatches(
  response: ApiListResponse<LossBatchDto>,
): LossBatchOption[] {
  return response.data.map((batch) => ({
    id: batch.id,
    batchNumber: batch.batch_number?.trim() || null,
    expiresAt: formatDate(batch.expiration_date),
    availableQuantity: batch.current_quantity,
  }))
}
