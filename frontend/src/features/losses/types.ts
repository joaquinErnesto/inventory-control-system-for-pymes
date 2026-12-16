import type {
  LossReasonValue,
  UnitOfMeasureValue,
} from '../../shared/constants/enums'

/**
 * `FR-LOSS-01`: `GET /losses` returns the loss record with the batch and the
 * user IDs plus the joined display names (B3). Missing names render as `—`.
 */
export type LossLogDto = {
  id: number
  batch_id: number
  user_id: number
  quantity_lost: number
  reason: LossReasonValue
  notes: string | null
  logged_at: string
  product_name: string | null
  batch_number: string | null
  username: string | null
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

/**
 * `B5`: losses filter bar state. Values are kept as strings so the controls stay
 * controlled; `buildLossParams` converts them into the query parameters.
 */
export type LossFilterValues = {
  productId: string
  reason: '' | LossReasonValue
  userId: string
  startDate: string
  endDate: string
}

export type LossFilterProductOption = {
  id: number
  label: string
}

export type LossFilterUserOption = {
  id: number
  label: string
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
 * `FR-LOSS-06`: `B5` filter options come from the real catalogs. Display names
 * of the list rows come joined from `GET /losses` (B3).
 */
export type LossCatalogItemDto = {
  id: number
  name: string
}

export type LossUserCatalogDto = {
  id: number
  username: string
}
