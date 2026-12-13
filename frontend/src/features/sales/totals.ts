import Decimal from 'decimal.js'
import type { PosCartLine } from './types'

export type CartTotals = {
  subtotalsByBatch: Record<number, string>
  total: string
}

/**
 * `FR-SALES-03`: subtotals and total are computed with `decimal.js` from the
 * batch's decimal strings. No `Number()` is involved, so the displayed total
 * can be compared with the backend's `total_amount`.
 */
export function calculateCartTotals(
  lines: readonly PosCartLine[],
): CartTotals {
  const subtotalsByBatch: Record<number, string> = {}
  let total = new Decimal(0)

  for (const line of lines) {
    const subtotal = new Decimal(line.unitPrice).times(line.quantity)

    subtotalsByBatch[line.batchId] = subtotal.toFixed(2)
    total = total.plus(subtotal)
  }

  return { subtotalsByBatch, total: total.toFixed(2) }
}
