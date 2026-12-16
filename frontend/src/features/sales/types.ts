import type {
  PaymentMethodValue,
  PaymentStatusValue,
  UnitOfMeasureValue,
} from '../../shared/constants/enums'

/**
 * `GET /products/search/?q=` returns the full product record. The POS only
 * needs the fields used to identify and describe the product.
 */
export type PosProductDto = {
  id: number
  name: string
  sku_or_barcode: string | null
  unit_of_measure: UnitOfMeasureValue
}

/**
 * `GET /batches?product_id=&has_stock=true` (B2). The unit price is the
 * batch's `selling_price`; it is never the product's `base_price`.
 */
export type SellableBatchDto = {
  id: number
  product_id: number
  batch_number: string | null
  current_quantity: number
  selling_price: string
  expiration_date: string | null
  received_date: string
}

export type PosProductOption = {
  id: number
  name: string
  sku: string | null
  unitLabel: string
}

export type SellableBatchRow = {
  id: number
  batchNumber: string | null
  expiresAt: string
  availableQuantity: number
  sellingPrice: string
}

/**
 * `FR-SALES-02`: a sale line keeps the batch's `selling_price` untouched. It is
 * a decimal string so the cart can compute totals with `decimal.js` later
 * (`FR-SALES-03`) without ever going through `Number`.
 */
export type PosCartLine = {
  batchId: number
  productId: number
  productName: string
  batchNumber: string | null
  unitPrice: string
  availableQuantity: number
  quantity: number
}

/**
 * `FR-SALES-04`: `POST /sales` only accepts product, quantity and unit price
 * per item. Discounts, taxes and split payments are not part of the contract.
 */
export type SaleItemPayload = {
  product_id: number
  quantity_sold: number
  unit_price: string
}

export type SalePayload = {
  customer_id: number | null
  payment_method: PaymentMethodValue
  payment_status: PaymentStatusValue
  items: SaleItemPayload[]
}

/**
 * Projection of the `POST /sales` response used by the POS confirmation.
 */
export type SaleDto = {
  id: number
  customer_id: number | null
  customer_name: string | null
  user_id: number
  employee_username: string
  payment_method: PaymentMethodValue
  payment_status: PaymentStatusValue
  total_amount: string
  sold_at: string
}

/**
 * `FR-SALES-08`: `GET /sales` returns the sale header plus its items and the
 * B3 display names resolved by the backend joins.
 */
export type SaleListDto = {
  id: number
  customer_id: number | null
  customer_name: string | null
  user_id: number
  employee_username: string
  payment_method: PaymentMethodValue
  payment_status: PaymentStatusValue
  total_amount: string
  sold_at: string
}

export type SaleReceiptItemDto = {
  product_id: number
  product_name: string
  batch_id: number
  quantity_sold: number
  unit_price: string
  subtotal: string
}

/**
 * `FR-SALES-06`: `GET /sales/{id}` is the only source of the receipt. Unlike
 * the list, it already includes `customer_name` and `employee_username`.
 */
export type SaleReceiptDto = {
  id: number
  sold_at: string
  total_amount: string
  payment_method: PaymentMethodValue
  payment_status: PaymentStatusValue
  customer_id: number | null
  customer_name: string | null
  user_id: number
  employee_username: string
  items: SaleReceiptItemDto[]
}

/**
 * `B5`: sales filter bar state. Values are kept as strings so the controls stay
 * controlled; `buildSaleParams` converts them into the query parameters.
 */
export type SaleFilterValues = {
  customerId: string
  paymentMethod: '' | PaymentMethodValue
  paymentStatus: '' | PaymentStatusValue
  startDate: string
  endDate: string
}

export type SaleCustomerOption = {
  id: number
  label: string
}

/**
 * `FR-SALES-08`: customer catalog for the B5 filter dropdown.
 */
export type SaleCustomerCatalogDto = {
  id: number
  name: string
}

export type SaleHistoryRow = {
  id: number
  folio: string
  soldAt: string
  customer: string
  cashier: string
  paymentMethod: string
  paymentStatus: string
  total: string
}

export type SaleReceiptLine = {
  productId: number
  batchId: number
  productName: string
  batchLabel: string
  quantity: number
  unitPrice: string
  subtotal: string
}

export type SaleReceiptModel = {
  id: number
  folio: string
  soldAt: string
  customer: string
  cashier: string
  paymentMethod: string
  paymentStatus: string
  lines: SaleReceiptLine[]
  subtotal: string
  total: string
}
