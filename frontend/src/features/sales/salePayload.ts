import type {
  PaymentMethodValue,
  PaymentStatusValue,
} from '../../shared/constants/enums'
import type { PosCartLine, SalePayload } from './types'

type SalePayloadOptions = {
  customerId?: number | null
  paymentMethod: PaymentMethodValue
  paymentStatus: PaymentStatusValue
}

/**
 * `FR-SALES-04`: maps the cart to the exact `POST /sales` payload. Items only
 * carry `product_id`, `quantity_sold` and the batch's `unit_price`; the
 * payload has no discounts, taxes or split payments.
 *
 * It lives outside `mappers.ts` so the POS shell does not pull the date
 * formatting used by the batch mappers into the main bundle.
 */
export function mapCartToSalePayload(
  lines: readonly PosCartLine[],
  options: SalePayloadOptions,
): SalePayload {
  return {
    customer_id: options.customerId ?? null,
    payment_method: options.paymentMethod,
    payment_status: options.paymentStatus,
    items: lines.map((line) => ({
      product_id: line.productId,
      quantity_sold: line.quantity,
      unit_price: line.unitPrice,
    })),
  }
}
