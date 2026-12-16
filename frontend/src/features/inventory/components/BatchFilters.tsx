import { CheckboxField } from '../../../shared/components/form/CheckboxField'
import { SelectField } from '../../../shared/components/form/SelectField'
import { TextField } from '../../../shared/components/form/TextField'
import { Button } from '../../../shared/components/ui/Button'
import { hasActiveBatchFilters } from '../filters'
import type { BatchFilterValues, CatalogOption } from '../types'

type BatchFiltersProps = {
  filters: BatchFilterValues
  supplierOptions: readonly CatalogOption[]
  onChange: (next: BatchFilterValues) => void
  onReset: () => void
}

/**
 * FR-INV-02: each control maps to a server filter of `GET /batches`:
 * `supplier_id`, `has_stock` and `expires_before`. The expiration control
 * sends the chosen date as a plain `yyyy-MM-dd` boundary; the list never
 * filters rows on the client.
 */
export function BatchFilters({
  filters,
  supplierOptions,
  onChange,
  onReset,
}: BatchFiltersProps) {
  return (
    <div className="space-y-3">
      <fieldset className="flex flex-wrap items-end gap-3">
        <legend className="sr-only">Filtros de lotes</legend>

        <div className="w-full max-w-[220px]">
          <SelectField
            label="Proveedor"
            value={filters.supplierId}
            onChange={(event) =>
              onChange({ ...filters, supplierId: event.target.value })
            }
          >
            <option value="">Todos los proveedores</option>
            {supplierOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.name}
              </option>
            ))}
          </SelectField>
        </div>

        <div className="w-full max-w-[190px]">
          <TextField
            label="Vence antes de"
            type="date"
            value={filters.expiresBefore}
            onChange={(event) =>
              onChange({ ...filters, expiresBefore: event.target.value })
            }
          />
        </div>

        <div className="flex h-10 items-center">
          <CheckboxField
            label="Solo con stock"
            checked={filters.hasStock}
            onChange={(event) =>
              onChange({ ...filters, hasStock: event.target.checked })
            }
          />
        </div>

        <Button
          variant="ghost"
          className="h-10 border border-line px-3"
          disabled={!hasActiveBatchFilters(filters)}
          onClick={onReset}
        >
          Limpiar filtros
        </Button>
      </fieldset>
    </div>
  )
}
