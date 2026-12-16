import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
} from '../../../shared/constants/enums'
import { SelectField } from '../../../shared/components/form/SelectField'
import { TextField } from '../../../shared/components/form/TextField'
import { Button } from '../../../shared/components/ui/Button'
import { hasActiveSaleFilters } from '../filters'
import type { SaleCustomerOption, SaleFilterValues } from '../types'

type SaleFiltersProps = {
  filters: SaleFilterValues
  onChange: (next: SaleFilterValues) => void
  onReset: () => void
  customerOptions: readonly SaleCustomerOption[]
}

/**
 * `FR-SALES-08` + B5: every control maps to a real query parameter of
 * `GET /sales` (customer, payment method, payment status and date range).
 * Dates are sent as local wall-clock boundaries by `buildSaleParams`.
 */
export function SaleFilters({
  filters,
  onChange,
  onReset,
  customerOptions,
}: SaleFiltersProps) {
  return (
    <fieldset className="flex flex-wrap items-end gap-3">
      <legend className="sr-only">Filtros de ventas</legend>

      <div className="w-full max-w-[170px]">
        <TextField
          label="Desde"
          type="date"
          max={filters.endDate || undefined}
          value={filters.startDate}
          onChange={(event) =>
            onChange({ ...filters, startDate: event.target.value })
          }
        />
      </div>

      <div className="w-full max-w-[170px]">
        <TextField
          label="Hasta"
          type="date"
          min={filters.startDate || undefined}
          value={filters.endDate}
          onChange={(event) =>
            onChange({ ...filters, endDate: event.target.value })
          }
        />
      </div>

      <div className="w-full max-w-[220px]">
        <SelectField
          label="Cliente"
          value={filters.customerId}
          onChange={(event) =>
            onChange({ ...filters, customerId: event.target.value })
          }
        >
          <option value="">Todos los clientes</option>
          {customerOptions.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </SelectField>
      </div>

      <div className="w-full max-w-[190px]">
        <SelectField
          label="Método de pago"
          value={filters.paymentMethod}
          onChange={(event) =>
            onChange({
              ...filters,
              paymentMethod: event.target
                .value as SaleFilterValues['paymentMethod'],
            })
          }
        >
          <option value="">Todos los métodos</option>
          {Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
      </div>

      <div className="w-full max-w-[190px]">
        <SelectField
          label="Estado del pago"
          value={filters.paymentStatus}
          onChange={(event) =>
            onChange({
              ...filters,
              paymentStatus: event.target
                .value as SaleFilterValues['paymentStatus'],
            })
          }
        >
          <option value="">Todos los estados</option>
          {Object.entries(PAYMENT_STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
      </div>

      <Button
        variant="ghost"
        className="h-10 border border-line px-3"
        disabled={!hasActiveSaleFilters(filters)}
        onClick={onReset}
      >
        Limpiar filtros
      </Button>
    </fieldset>
  )
}
