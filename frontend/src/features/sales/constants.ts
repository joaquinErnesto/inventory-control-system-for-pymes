/**
 * `FR-SALES-01`: the POS searches the product catalog and the sellable
 * batches of the selected product with server-side requests.
 */
export const POS_SEARCH_DEBOUNCE_MS = 300

export const POS_SEARCH_LIMIT = 20

/**
 * `GET /batches` caps the page at 100 records. The POS asks for one product
 * with stock, so a single page covers every sellable batch in practice.
 */
export const POS_BATCH_LIMIT = 100

/**
 * `FR-SALES-08`: `GET /sales` only sorts by `sold_at` and `total_amount`, so
 * the history table must not offer sorting on customer, cashier or status.
 */
export const SALES_SORT_FIELDS = ['sold_at', 'total_amount'] as const

export type SalesSortField = (typeof SALES_SORT_FIELDS)[number]

export const DEFAULT_SALES_SORT: SalesSortField = 'sold_at'

export const SALES_PAGE_SIZE = 20

/**
 * `FR-SALES-08`: B3 names come from the customer and user catalogs. The
 * backend caps pages at 100 records, the same limit the other catalogs use.
 */
export const SALE_CATALOG_LIMIT = 100

export const SALE_CATALOG_STALE_TIME = 5 * 60 * 1000

export function isSalesSortField(value: string): value is SalesSortField {
  return (SALES_SORT_FIELDS as readonly string[]).includes(value)
}

export const CASH_CONSUMER_LABEL = 'Consumidor final'
