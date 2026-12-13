import { useId } from 'react'
import { SelectField } from '../../../shared/components/form/SelectField'
import { TextField } from '../../../shared/components/form/TextField'
import { Icon } from '../../../shared/components/ui/Icon'

/**
 * `FR-LOSS-06` + B5: `GET /losses` exposes no date, product, reason or user
 * filters. The controls stay visible and disabled with an explanation, and the
 * page never filters the loaded records on the client.
 */
export function LossFilters() {
  const helpId = useId()

  return (
    <div className="space-y-3">
      <fieldset
        disabled
        aria-describedby={helpId}
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5"
      >
        <legend className="sr-only">Filtros de pérdidas</legend>

        <TextField
          label="Desde"
          type="date"
          disabled
          aria-describedby={helpId}
        />

        <TextField
          label="Hasta"
          type="date"
          disabled
          aria-describedby={helpId}
        />

        <SelectField label="Producto" disabled defaultValue="" aria-describedby={helpId}>
          <option value="">Todos</option>
        </SelectField>

        <SelectField label="Motivo" disabled defaultValue="" aria-describedby={helpId}>
          <option value="">Todos</option>
        </SelectField>

        <SelectField
          label="Registrado por"
          disabled
          defaultValue=""
          aria-describedby={helpId}
        >
          <option value="">Todos</option>
        </SelectField>
      </fieldset>

      <p id={helpId} className="flex items-start gap-2 text-sm text-muted">
        <Icon name="info" className="mt-0.5 text-[18px]" />
        Los filtros de pérdidas estarán disponibles cuando la API los acepte
        (B5). Mientras tanto, esta lista muestra todas las pérdidas permitidas,
        paginadas y ordenadas en el servidor.
      </p>
    </div>
  )
}
