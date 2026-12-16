import Decimal from 'decimal.js'
import { format, parseISO } from 'date-fns'
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  type PaymentMethodValue,
  type PaymentStatusValue,
} from '../../shared/constants/enums'
import { mapAuditBalance } from '../../shared/lib/batchAudit'
import { formatUnits } from '../../shared/lib/counts'
import { formatDate, formatDateTime } from '../../shared/lib/dates'
import { formatMoney } from '../../shared/lib/money'
import { mapPage, type PageModel } from '../../shared/lib/pagination'
import type { ApiListResponse } from '../../shared/types/api'
import {
  EXPIRING_CRITICAL_DAYS,
  LOW_STOCK_STATUS_LABELS,
} from './constants'
import type {
  BatchAuditReportDto,
  BatchAuditRow,
  BatchPickerDto,
  BatchPickerRow,
  DailySalesPoint,
  ExpiringBatchDto,
  ExpiringRow,
  LowStockItemDto,
  LowStockRow,
  SalesPerformanceDto,
  SalesPerformanceModel,
} from './types'

function paymentMethodLabel(value: string): string {
  return Object.hasOwn(PAYMENT_METHOD_LABELS, value)
    ? PAYMENT_METHOD_LABELS[value as PaymentMethodValue]
    : '—'
}

function paymentStatusLabel(value: string): string {
  return Object.hasOwn(PAYMENT_STATUS_LABELS, value)
    ? PAYMENT_STATUS_LABELS[value as PaymentStatusValue]
    : '—'
}

function daysLabel(days: number): string {
  if (days <= 0) {
    return 'Vence hoy'
  }

  return days === 1 ? '1 día restante' : `${days} días restantes`
}

/**
 * `FR-REP-02`: "Faltante" is `min_threshold - current_stock`, computed with
 * `decimal.js` over the backend numbers. The backend only returns products at
 * or below the threshold, so the shortage is never negative; it is clamped to
 * `0` anyway instead of showing an invented negative gap.
 */
export function mapLowStock(items: readonly LowStockItemDto[]): LowStockRow[] {
  return items.map((item) => {
    const shortage = new Decimal(item.min_threshold).minus(item.current_stock)

    return {
      productId: item.product_id,
      productName: item.product_name,
      currentStock: item.current_stock,
      minThreshold: item.min_threshold,
      shortage: shortage.gt(0) ? shortage.toFixed(0) : '0',
      status: item.status === 'REORDER_NOW' ? 'reorder' : 'at_threshold',
      statusLabel: LOW_STOCK_STATUS_LABELS[item.status] ?? '-',
      categoryName: item.category_name,
      lastEntryLabel: formatDateTime(item.last_entry_at),
    }
  })
}

/**
 * `FR-REP-03` + B4: the rows carry the real batch/product IDs, supplier and
 * prices. Prices are formatted with `Intl` from the backend decimal strings;
 * the urgency label is derived from the backend's own `days_remaining`.
 */
export function mapExpiringBatches(
  items: readonly ExpiringBatchDto[],
): ExpiringRow[] {
  return items.map((item) => ({
    id: String(item.batch_id),
    batchId: item.batch_id,
    productId: item.product_id,
    productName: item.product_name,
    batchLabel: item.batch_number?.trim() || '—',
    supplierName: item.supplier?.trim() || null,
    quantity: item.current_quantity,
    quantityLabel: formatUnits(item.current_quantity),
    costPriceLabel: formatMoney(item.cost_price),
    sellingPriceLabel: formatMoney(item.selling_price),
    expiresAt: formatDate(item.expiration_date),
    daysRemaining: item.days_remaining,
    daysLabel: daysLabel(item.days_remaining),
    urgency:
      item.days_remaining <= 0
        ? 'expired'
        : item.days_remaining <= EXPIRING_CRITICAL_DAYS
          ? 'critical'
          : 'soon',
  }))
}

/**
 * `FR-REP-04`: the KPIs come straight from the backend. The only derived
 * calculation is the daily series, grouped on the client over `sales_records`
 * because the endpoint returns the records but not the series. The `value`
 * field exists only because the chart needs a numeric primitive; the decimal
 * string stays authoritative, exactly like `formatMoney` does.
 */
export function mapSalesPerformance(
  report: SalesPerformanceDto,
): SalesPerformanceModel {
  const buckets = new Map<string, { total: Decimal; count: number }>()

  for (const record of report.sales_records) {
    const day = format(parseISO(record.sold_at), 'yyyy-MM-dd')
    const bucket = buckets.get(day) ?? { total: new Decimal(0), count: 0 }

    bucket.total = bucket.total.plus(new Decimal(record.total_amount))
    bucket.count += 1

    buckets.set(day, bucket)
  }

  const daily: DailySalesPoint[] = [...buckets.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([date, bucket]) => ({
      date,
      label: formatDate(date),
      total: bucket.total.toFixed(2),
      value: bucket.total.toNumber(),
      count: bucket.count,
    }))

  return {
    totalSales: report.total_sales_count,
    totalRevenue: report.total_revenue,
    averageSale: report.average_sale,
    daily,
    records: report.sales_records.map((record) => ({
      id: record.id,
      folio: `#${record.id}`,
      soldAt: formatDateTime(record.sold_at),
      paymentMethod: paymentMethodLabel(record.payment_method),
      paymentStatus: paymentStatusLabel(record.payment_status),
      total: formatMoney(record.total_amount),
    })),
  }
}

/**
 * `FR-REP-07`: the batch selector projects the real `GET /batches` fields,
 * including the joined product name resolved by the backend (B3).
 */
export function mapBatchPicker(
  response: ApiListResponse<BatchPickerDto>,
): PageModel<BatchPickerRow> {
  return mapPage(response, (batch) => ({
    id: batch.id,
    batchLabel: batch.batch_number?.trim() || `#${batch.id}`,
    currentQuantity: batch.current_quantity,
    expiresAt: batch.expiration_date
      ? formatDate(batch.expiration_date)
      : null,
    receivedAt: formatDateTime(batch.received_date),
  }))
}

/**
 * `FR-REP-07`: the running balance is the same derived value the batch detail
 * shows, so both screens use `shared/lib/batchAudit`.
 */
export function mapBatchAuditReport(
  report: BatchAuditReportDto,
): BatchAuditRow[] {
  return mapAuditBalance(report)
}
