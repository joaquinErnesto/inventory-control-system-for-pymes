import Decimal from 'decimal.js'
import {
  TRANSACTION_TYPE_LABELS,
  type TransactionTypeValue,
} from '../constants/enums'
import { formatSignedCount } from './counts'
import { formatDateTime } from './dates'

/**
 * Structural subset of `GET /reports/batch-audit/{batch_id}`. Both the
 * inventory detail and the batch audit report render the same trail, so the
 * running balance is derived once here instead of duplicating the rule in two
 * features (SPEC §5: features never import from another feature).
 */
export type BatchAuditSource = {
  initial_quantity: number
  audit_trail: readonly {
    performed_at: string
    type: string
    quantity_change: number
    notes: string | null
  }[]
}

export type BatchAuditBalanceRow = {
  id: string
  performedAt: string
  typeLabel: string
  quantity: number
  quantityLabel: string
  balanceLabel: string
  notes: string | null
}

function transactionTypeLabel(value: string): string {
  return Object.hasOwn(TRANSACTION_TYPE_LABELS, value)
    ? TRANSACTION_TYPE_LABELS[value as TransactionTypeValue]
    : value
}

function optionalText(value: string | null): string | null {
  return value?.trim() || null
}

/**
 * The backend already logs the reception as an `IN` movement equal to
 * `initial_quantity`, so that opening row starts at the initial quantity
 * instead of adding it twice. The running balance is the only derived value
 * and is computed with `decimal.js` in ascending order.
 */
export function mapAuditBalance(
  audit: BatchAuditSource,
): BatchAuditBalanceRow[] {
  const ascending = [...audit.audit_trail].sort((left, right) =>
    left.performed_at.localeCompare(right.performed_at),
  )
  let balance = new Decimal(audit.initial_quantity)
  let openingApplied = false

  return ascending.map((transaction, index) => {
    const isOpening =
      !openingApplied &&
      transaction.type === 'IN' &&
      transaction.quantity_change === audit.initial_quantity

    if (isOpening) {
      openingApplied = true
    } else {
      balance = balance.plus(transaction.quantity_change)
    }

    return {
      id: `${transaction.performed_at}-${index}`,
      performedAt: formatDateTime(transaction.performed_at),
      typeLabel: transactionTypeLabel(transaction.type),
      quantity: transaction.quantity_change,
      quantityLabel: formatSignedCount(transaction.quantity_change),
      balanceLabel: balance.toFixed(0),
      notes: optionalText(transaction.notes),
    }
  })
}
