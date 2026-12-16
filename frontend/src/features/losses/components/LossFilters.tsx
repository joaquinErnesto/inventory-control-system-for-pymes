import { LOSS_REASON_LABELS } from '../../../shared/constants/enums'
import { SelectField } from '../../../shared/components/form/SelectField'
import { TextField } from '../../../shared/components/form/TextField'
import { Button } from '../../../shared/components/ui/Button'
import { LOSS_REASONS } from '../constants'
import { hasActiveLossFilters } from '../filters'
import type {
  LossFilterProductOption,
  LossFilterUserOption,
  LossFilterValues,
} from '../types'

type LossFiltersProps = {
  filters: LossFilterValues
  onChange: (next: LossFilterValues) => void
  onReset: () => void
  productOptions: readonly LossFilterProductOption[]
  userOptions: readonly LossFilterUserOption[]
  canFilterByUser: boolean
}

/**
 * `FR-LOSS-06` + B5: every control maps to a real query parameter of
 * `GET /losses` (product, reason, user and date range). `Registrado por` is
 * hidden for employees because the backend always scopes them to their own
 * records.
 */
export function LossFilters({
  filters,
  onChange,
  onReset,
  productOptions,
  userOptions,
  canFilterByUser,
}: LossFiltersProps) {
  return (
    <fieldset className="flex flex-wrap items-end gap-3">
      <legend className="sr-only">Filtros de pérdidas</legend>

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
          label="Producto"
          value={filters.productId}
          onChange={(event) =>
            onChange({ ...filters, productId: event.target.value })
          }
        >
          <option value="">Todos los productos</option>
          {productOptions.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </SelectField>
      </div>

      <div className="w-full max-w-[170px]">
        <SelectField
          label="Motivo"
          value={filters.reason}
          onChange={(event) =>
            onChange({
              ...filters,
              reason: event.target.value as LossFilterValues['reason'],
            })
          }
        >
          <option value="">Todos los motivos</option>
          {LOSS_REASONS.map((reason) => (
            <option key={reason} value={reason}>
              {LOSS_REASON_LABELS[reason]}
            </option>
          ))}
        </SelectField>
      </div>

      {canFilterByUser ? (
        <div className="w-full max-w-[190px]">
          <SelectField
            label="Registrado por"
            value={filters.userId}
            onChange={(event) =>
              onChange({ ...filters, userId: event.target.value })
            }
          >
            <option value="">Todos los usuarios</option>
            {userOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </SelectField>
        </div>
      ) : null}

      <Button
        variant="ghost"
        className="h-10 border border-line px-3"
        disabled={!hasActiveLossFilters(filters)}
        onClick={onReset}
      >
        Limpiar filtros
      </Button>
    </fieldset>
  )
}
