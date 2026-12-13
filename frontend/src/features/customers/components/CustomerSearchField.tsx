import { TextField } from '../../../shared/components/form/TextField'
import { Icon } from '../../../shared/components/ui/Icon'

type CustomerSearchFieldProps = {
  value: string
  onChange: (value: string) => void
}

/**
 * `FR-CUST-01`: server-side search. Clearing the field restores the paginated
 * list, so the page only needs to react to a value change.
 */
export function CustomerSearchField({
  value,
  onChange,
}: CustomerSearchFieldProps) {
  return (
    <div className="max-w-sm">
      <TextField
        label="Buscar clientes"
        type="search"
        value={value}
        placeholder="Nombre, identificación, teléfono o correo"
        maxLength={100}
        onChange={(event) => onChange(event.target.value)}
        trailing={
          value ? (
            <button
              type="button"
              aria-label="Limpiar búsqueda"
              className="flex h-6 w-6 items-center justify-center rounded-full text-muted transition-colors hover:text-ink"
              onClick={() => onChange('')}
            >
              <Icon name="close" className="text-[18px]" />
            </button>
          ) : undefined
        }
      />
    </div>
  )
}
