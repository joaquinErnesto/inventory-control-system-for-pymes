/**
 * `FR-REP-03`: `GET /reports/expiring-soon?days=` accepts 1–365 days.
 */
export const EXPIRING_DAYS_MIN = 1

export const EXPIRING_DAYS_MAX = 365

export const EXPIRING_DAYS_DEFAULT = 30

/**
 * `FR-REP-07`: the batch selector uses the same 20-row server page as the
 * inventory list.
 */
export const AUDIT_PICKER_PAGE_SIZE = 20

export const AUDIT_PICKER_SORT = {
  field: 'received_date',
  order: 'desc',
} as const

/**
 * `FR-REP-04`: the sales performance report requires a date range. The default
 * period is the last 30 days, both bounds included.
 */
export const PERFORMANCE_DEFAULT_DAYS = 30

/**
 * `FR-REP-02`: backend status values for the low stock report.
 */
export const LOW_STOCK_STATUS_LABELS = {
  REORDER_NOW: 'Reponer ya',
  AT_THRESHOLD: 'En el mínimo',
} as const

export const REPORT_PAGE_SIZE = 20

/**
 * `FR-REP-06`: a sale with less than this many days left is shown as critical.
 */
export const EXPIRING_CRITICAL_DAYS = 3
