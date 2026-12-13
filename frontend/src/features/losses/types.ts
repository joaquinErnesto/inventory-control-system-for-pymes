import type {
  LossReasonValue,
  UnitOfMeasureValue,
} from '../../shared/constants/enums'

/**
 * `FR-LOSS-01`: `GET /losses` returns the loss record with the batch and the
 * user IDs. Names are resolved with the catalogs (B3) or shown as `—`.
 */
export type LossLogDto = {
  id: number
  batch_id: number
  user_id: number
  quantity_lost: number
  reason: LossReasonValue
  notes: string | null
  logged_at: string
}

/**
 * `FR-LOSS-02`: `POST /losses` accepts only the batch, the quantity, the
 * reason and optional notes. The user comes from the token.
 */
export type LossPayload = {
  batch_id: number
  quantity_lost: number
  reason: LossReasonValue
  notes: string | null
}

export type LossCatalogNames = {
  productNames: ReadonlyMap<number, string>
  batchNumbers: ReadonlyMap<number, string>
  batchProducts: ReadonlyMap<number, number>
  userNames: ReadonlyMap<number, string>
}

export type LossRow = {
  id: number
  loggedAt: string
  productName: string | null
  batchLabel: string | null
  quantity: number
  quantityLabel: string
  reasonValue: LossReasonValue
  reason: string
  userName: string | null
  notes: string | null
}

/**
 * `FR-LOSS-05`: the "acta", the folio and the daily movements table have no
 * endpoint, so they are replaced by a summary computed over the loaded page.
 */
export type LossSummary = {
  totalRecords: number
  pageRecords: number
  pageUnits: number
  reasonCounts: Array<{
    reason: LossReasonValue
    label: string
    count: number
  }>
}

export type LossFormValues = {
  batch_id: string
  quantity_lost: string
  reason: string
  notes: string
}

export type LossProductDto = {
  id: number
  name: string
  sku_or_barcode: string | null
  unit_of_measure: UnitOfMeasureValue
}

export type LossBatchDto = {
  id: number
  product_id: number
  batch_number: string | null
  current_quantity: number
  expiration_date: string | null
}

/**
 * `FR-LOSS-02`: product search option and the sellable batches of the chosen
 * product, with the stock the UI needs to cap the quantity (`FR-LOSS-04`).
 */
export type LossProductOption = {
  id: number
  name: string
  detail: string | null
}

export type LossBatchOption = {
  id: number
  batchNumber: string | null
  expiresAt: string
  availableQuantity: number
}

/**
 * `FR-LOSS-06`: B3 lookups for the list. Batches carry `product_id`, which
 * lets the history resolve the product name without extra per-row calls.
 */
export type LossBatchCatalogDto = {
  id: number
  product_id: number
  batch_number: string | null
}

export type LossCatalogItemDto = {
  id: number
  name: string
}

export type LossUserCatalogDto = {
  id: number
  username: string
}
