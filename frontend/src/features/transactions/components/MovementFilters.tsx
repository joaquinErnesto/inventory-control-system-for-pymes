import { TRANSACTION_TYPE_LABELS } from '../../../shared/constants/enums'
import { SelectField } from '../../../shared/components/form/SelectField'
import { TextField } from '../../../shared/components/form/TextField'
import { Button } from '../../../shared/components/ui/Button'
import { formatDate } from '../../../shared/lib/dates'
import { hasActiveMovementFilters } from '../filters'
import type { CatalogOption, MovementFilterValues } from '../types'

type MovementFiltersProps = {
  filters: MovementFilterValues
  onChange: (next: MovementFilterValues) => void
  onReset: () => void
  productOptions: readonly CatalogOption[]
  batchOptions: readonly CatalogOption[]
  userOptions: readonly CatalogOption[]
  canFilterByUser: boolean
  productFilterUnavailable: boolean
  batchFilterUnavailable: boolean
  userFilterUnavailable: boolean
}

function rangeLabel(startDate: string, endDate: string): string | null {
  if (startDate && endDate) {
    return `Del ${formatDate(startDate)} al ${formatDate(endDate)}`
  }

  if (startDate) {
    return `Desde ${formatDate(startDate)}`
  }

  if (endDate) {
    return `Hasta ${formatDate(endDate)}`
  }

  return null
}

/**
 * FR-MOV-01 / FR-MOV-02: every filter maps to a real query parameter of
 * `GET /inventory-transactions`. Dates are shown in locale `es` and sent as
 * local wall-clock boundaries by `buildMovementParams`.
 */
export function MovementFilters({
  filters,
  onChange,
  onReset,
  productOptions,
  batchOptions,
  userOptions,
  canFilterByUser,
  productFilterUnavailable,
  batchFilterUnavailable,
  userFilterUnavailable,
}: MovementFiltersProps) {
  const unavailable = [
    productFilterUnavailable ? 'productos' : null,
    batchFilterUnavailable ? 'lotes' : null,
    userFilterUnavailable ? 'usuarios' : null,
  ].filter((label): label is string => label !== null)

  const dates = rangeLabel(filters.startDate, filters.endDate)

  return (
    <div className="space-y-3">
      <fieldset className="flex flex-wrap items-end gap-3">
        <legend className="sr-only">Filtros de movimientos</legend>

        <div className="w-full max-w-[170px]">
          <SelectField
            label="Tipo"
            value={filters.transactionType}
            onChange={(event) =>
              onChange({
                ...filters,
                transactionType: event.target.value as MovementFilterValues['transactionType'],
              })
            }
          >
            <option value="">Todos los tipos</option>
            {Object.entries(TRANSACTION_TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </SelectField>
        </div>

        <div className="w-full max-w-[220px]">
          <SelectField
            label="Producto"
            value={filters.productId}
            disabled={productFilterUnavailable}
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

        <div className="w-full max-w-[190px]">
          <SelectField
            label="Lote"
            value={filters.batchId}
            disabled={batchFilterUnavailable}
            onChange={(event) =>
              onChange({ ...filters, batchId: event.target.value })
            }
          >
            <option value="">Todos los lotes</option>
            {batchOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </SelectField>
        </div>

        {canFilterByUser ? (
          <div className="w-full max-w-[190px]">
            <SelectField
              label="Usuario"
              value={filters.userId}
              disabled={userFilterUnavailable}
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

        <div className="w-full max-w-[160px]">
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

        <div className="w-full max-w-[160px]">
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

        <Button
          variant="ghost"
          className="h-10 border border-line px-3"
          disabled={!hasActiveMovementFilters(filters)}
          onClick={onReset}
        >
          Limpiar filtros
        </Button>
      </fieldset>

      {dates ? <p className="text-sm text-muted">{dates}</p> : null}

      {unavailable.length > 0 ? (
        <p role="status" className="text-sm text-muted">
          No se pudieron cargar {unavailable.join(' ni ')} para filtrar. La
          lista sigue mostrando los movimientos del servidor.
        </p>
      ) : null}
    </div>
  )
}
