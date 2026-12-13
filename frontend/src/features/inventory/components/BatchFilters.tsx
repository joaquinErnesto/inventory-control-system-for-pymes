import { useId } from 'react'
import { CheckboxField } from '../../../shared/components/form/CheckboxField'
import { SelectField } from '../../../shared/components/form/SelectField'
import { Icon } from '../../../shared/components/ui/Icon'

/**
 * FR-INV-02: `GET /batches` already accepts `supplier_id`, `has_stock` and
 * `expires_before` (B2 closed), but the inventory increment has not enabled
 * the controls yet. They stay visible and disabled, and no client-side
 * filtering is applied to the page.
 */
export function BatchFilters() {
  const helpId = useId()

  return (
    <div className="space-y-3">
      <fieldset
        disabled
        aria-describedby={helpId}
        className="flex flex-wrap items-end gap-3"
      >
        <legend className="sr-only">Filtros de lotes</legend>

        <div className="w-full max-w-[220px]">
          <SelectField
            label="Proveedor"
            disabled
            defaultValue=""
            aria-describedby={helpId}
          >
            <option value="">Todos los proveedores</option>
          </SelectField>
        </div>

        <div className="w-full max-w-[220px]">
          <SelectField
            label="Vencimiento"
            disabled
            defaultValue=""
            aria-describedby={helpId}
          >
            <option value="">Todos los vencimientos</option>
          </SelectField>
        </div>

        <div className="flex h-10 items-center">
          <CheckboxField
            label="Solo con stock"
            disabled
            aria-describedby={helpId}
          />
        </div>
      </fieldset>

      <p
        id={helpId}
        className="flex items-start gap-2 text-sm text-muted"
      >
        <Icon name="info" className="mt-0.5 text-[18px]" />
        Los filtros por proveedor, stock y vencimiento estarán disponibles en
        el próximo incremento de inventario. Mientras tanto, esta lista muestra
        todos los lotes, paginados y ordenados en el servidor.
      </p>
    </div>
  )
}
