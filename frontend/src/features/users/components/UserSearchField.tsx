import { TextField } from '../../../shared/components/form/TextField'
import { Icon } from '../../../shared/components/ui/Icon'

type UserSearchFieldProps = {
  value: string
  onChange: (value: string) => void
}

/**
 * `FR-USR-04` / B6: server-side username search. Clearing the field restores
 * the paginated list, so the page only reacts to a value change.
 */
export function UserSearchField({ value, onChange }: UserSearchFieldProps) {
  return (
    <div className="max-w-sm">
      <TextField
        label="Buscar usuarios"
        type="search"
        value={value}
        placeholder="Nombre de usuario"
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
