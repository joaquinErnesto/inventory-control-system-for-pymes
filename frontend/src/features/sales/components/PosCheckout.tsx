import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Alert } from '../../../shared/components/feedback/Alert'
import { SelectField } from '../../../shared/components/form/SelectField'
import { Button } from '../../../shared/components/ui/Button'
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  type PaymentMethodValue,
  type PaymentStatusValue,
} from '../../../shared/constants/enums'
import { saleReceiptPath } from '../../../shared/constants/navigation'
import { useCreateSale } from '../hooks/useCreateSale'
import { usePosCart } from '../hooks/usePosCart'
import { mapCartToSalePayload } from '../salePayload'
import { saleErrorMessage } from '../saleError'

/**
 * `FR-SALES-04`: mirrors the backend contract. Only cash, card and transfer
 * are offered (no split payments) and the payload carries no discounts or
 * taxes. `FR-SALES-05`: a confirmed sale invalidates the affected resources
 * (see `useCreateSale`) and navigates to the receipt. `FR-SALES-09`: the
 * backend's rejection message is shown as-is so a stock failure is readable.
 */
const PAYMENT_METHODS: readonly PaymentMethodValue[] = [
  'Cash',
  'Card',
  'Transfer',
]

const PAYMENT_STATUSES: readonly PaymentStatusValue[] = ['Paid', 'Pending']

export function PosCheckout() {
  const { lines, clear } = usePosCart()
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethodValue>('Cash')
  const [paymentStatus, setPaymentStatus] =
    useState<PaymentStatusValue>('Paid')
  const sale = useCreateSale()
  const navigate = useNavigate()

  const exceedsAvailableStock = lines.some(
    (line) => line.quantity > line.availableQuantity,
  )

  function handleSubmit() {
    const payload = mapCartToSalePayload(lines, {
      customerId: null,
      paymentMethod,
      paymentStatus,
    })

    sale.mutate(payload, {
      onSuccess: (created) => {
        clear()
        navigate(saleReceiptPath(created.id))
      },
    })
  }

  return (
    <section
      aria-label="Cobro de la venta"
      className="space-y-3 border-t border-line pt-3"
    >
      <h3 className="text-sm font-semibold text-ink">Cobro</h3>

      <SelectField
        label="Método de pago"
        value={paymentMethod}
        disabled={sale.isPending}
        onChange={(event) =>
          setPaymentMethod(event.target.value as PaymentMethodValue)
        }
      >
        {PAYMENT_METHODS.map((method) => (
          <option key={method} value={method}>
            {PAYMENT_METHOD_LABELS[method]}
          </option>
        ))}
      </SelectField>

      <SelectField
        label="Estado del pago"
        value={paymentStatus}
        disabled={sale.isPending}
        onChange={(event) =>
          setPaymentStatus(event.target.value as PaymentStatusValue)
        }
      >
        {PAYMENT_STATUSES.map((status) => (
          <option key={status} value={status}>
            {PAYMENT_STATUS_LABELS[status]}
          </option>
        ))}
      </SelectField>

      <p className="text-xs text-muted">Cliente: consumidor final.</p>

      {sale.isError ? <Alert>{saleErrorMessage(sale.error)}</Alert> : null}

      <Button
        fullWidth
        disabled={lines.length === 0 || exceedsAvailableStock || sale.isPending}
        onClick={handleSubmit}
      >
        {sale.isPending ? 'Registrando venta…' : 'Confirmar venta'}
      </Button>
    </section>
  )
}
