import {
  TRANSACTION_TYPE_LABELS,
  type TransactionTypeValue,
} from '../../shared/constants/enums'
import { formatSignedCount } from '../../shared/lib/counts'
import { formatDateTime } from '../../shared/lib/dates'
import { mapPage, type PageModel } from '../../shared/lib/pagination'
import type { ApiListResponse, ApiSuccessResponse } from '../../shared/types/api'
import type {
  InventoryTransactionDto,
  MovementCatalogNames,
  MovementRow,
  MovementSummary,
  TransactionSummaryDto,
} from './types'

const EMPTY_CATALOG_NAMES: MovementCatalogNames = {
  productNames: new Map(),
  batchNumbers: new Map(),
  userNames: new Map(),
}

export function transactionTypeLabel(value: string): string {
  return Object.hasOwn(TRANSACTION_TYPE_LABELS, value)
    ? TRANSACTION_TYPE_LABELS[value as TransactionTypeValue]
    : '—'
}

/**
 * FR-MOV-03: B3 names are resolved by the caller with the product, batch and
 * user catalogs. Anything the catalog does not contain renders as `—`; no
 * placeholder text is invented.
 */
export function mapMovements(
  response: ApiListResponse<InventoryTransactionDto>,
  names: MovementCatalogNames = EMPTY_CATALOG_NAMES,
): PageModel<MovementRow> {
  return mapPage(response, (movement) => ({
    id: movement.id,
    performedAt: formatDateTime(movement.performed_at),
    transactionType: movement.transaction_type,
    typeLabel: transactionTypeLabel(movement.transaction_type),
    quantity: movement.quantity_changed,
    quantityLabel: formatSignedCount(movement.quantity_changed),
    productName: names.productNames.get(movement.product_id) ?? null,
    batchLabel: names.batchNumbers.get(movement.batch_id) ?? null,
    userName: names.userNames.get(movement.user_id) ?? null,
    notes: movement.notes?.trim() || null,
  }))
}

/**
 * FR-MOV-04: the cards are a faithful copy of the backend summary. Counts are
 * never recalculated from the visible page, which would hide the rest of the
 * ledger and the employee scope.
 */
export function mapTransactionSummary(
  response: ApiSuccessResponse<TransactionSummaryDto>,
): MovementSummary {
  return {
    total: response.data.total_transactions,
    incoming: response.data.incoming_transactions,
    outgoing: response.data.outgoing_transactions,
    losses: response.data.loss_transactions,
    adjustments: response.data.adjustment_transactions,
  }
}
