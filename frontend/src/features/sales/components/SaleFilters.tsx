import { SelectField } from '../../../shared/components/form/SelectField'
import { TextField } from '../../../shared/components/form/TextField'

const FILTERS_NOTE_ID = 'sales-filters-note'

/**
 * `FR-SALES-08` + B5: `GET /sales` exposes no date, customer, cashier, payment
 * method or status filters. The controls are rendered disabled with an
 * explanation and never filter the loaded page on the client.
 */
export function SaleFilters() {
  return (
    <div className="space-y-2">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <TextField
          label="Desde"
          type="date"
          disabled
          aria-describedby={FILTERS_NOTE_ID}
        />

        <TextField
          label="Hasta"
          type="date"
          disabled
          aria-describedby={FILTERS_NOTE_ID}
        />

        <SelectField
          label="Cliente"
          disabled
          aria-describedby={FILTERS_NOTE_ID}
          defaultValue=""
        >
          <option value="">Todos</option>
        </SelectField>

        <SelectField
          label="Método de pago"
          disabled
          aria-describedby={FILTERS_NOTE_ID}
          defaultValue=""
        >
          <option value="">Todos</option>
        </SelectField>

        <SelectField
          label="Estado del pago"
          disabled
          aria-describedby={FILTERS_NOTE_ID}
          defaultValue=""
        >
          <option value="">Todos</option>
        </SelectField>
      </div>

      <p id={FILTERS_NOTE_ID} className="text-xs text-muted">
        Disponibles cuando la API de ventas acepte filtros (B5). Por ahora la
        tabla muestra todas las ventas, sin filtrar en el navegador.
      </p>
    </div>
  )
}
