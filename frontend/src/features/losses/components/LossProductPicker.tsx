import { requestErrorMessage } from '../../../shared/api/errors'
import { Alert } from '../../../shared/components/feedback/Alert'
import { TextField } from '../../../shared/components/form/TextField'
import { Button } from '../../../shared/components/ui/Button'
import type { LossProductOption } from '../types'

type LossProductPickerProps = {
  query: string
  onQueryChange: (value: string) => void
  options: readonly LossProductOption[]
  selected: LossProductOption | null
  onSelect: (option: LossProductOption) => void
  onClear: () => void
  isSearching: boolean
  isPending: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
}

/**
 * `FR-LOSS-02`: server-side product search for the loss form. It only renders
 * what `GET /products/search/?q=` returned.
 */
export function LossProductPicker({
  query,
  onQueryChange,
  options,
  selected,
  onSelect,
  onClear,
  isSearching,
  isPending,
  isError,
  error,
  onRetry,
}: LossProductPickerProps) {
  return (
    <section aria-label="Producto de la pérdida" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-line bg-surface px-3 py-2">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
            Producto
          </p>
          <p className="text-sm font-medium text-ink">
            {selected?.name ?? 'Sin producto seleccionado'}
          </p>
          {selected?.detail ? (
            <p className="font-mono text-xs text-muted">{selected.detail}</p>
          ) : null}
        </div>

        {selected ? (
          <Button
            variant="ghost"
            className="h-8 border border-line px-3 text-sm"
            onClick={onClear}
          >
            Quitar
          </Button>
        ) : null}
      </div>

      <TextField
        label="Buscar producto"
        type="search"
        placeholder="Nombre, SKU o descripción"
        maxLength={100}
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
      />

      {!isSearching ? (
        <p className="text-sm text-muted">
          Busca el producto cuya pérdida vas a registrar.
        </p>
      ) : null}

      {isSearching && isPending ? (
        <p role="status" className="text-sm text-muted">
          Buscando productos…
        </p>
      ) : null}

      {isSearching && isError ? (
        <div className="space-y-2">
          <Alert>{requestErrorMessage(error)}</Alert>
          <Button
            variant="ghost"
            className="h-8 px-0 text-sm text-palm"
            onClick={onRetry}
          >
            Reintentar
          </Button>
        </div>
      ) : null}

      {isSearching && !isPending && !isError ? (
        options.length > 0 ? (
          <ul
            aria-label="Productos encontrados"
            className="divide-y divide-line rounded-[6px] border border-line bg-surface"
          >
            {options.map((option) => {
              const isSelected = option.id === selected?.id

              return (
                <li
                  key={option.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                >
                  <div>
                    <p className="text-sm font-medium text-ink">{option.name}</p>
                    <p className="font-mono text-xs text-muted">
                      {option.detail ?? '—'}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    className="h-8 border border-line px-3 text-sm text-palm"
                    aria-label={
                      isSelected
                        ? `Producto seleccionado ${option.name}`
                        : `Seleccionar ${option.name}`
                    }
                    disabled={isSelected}
                    onClick={() => onSelect(option)}
                  >
                    {isSelected ? 'Seleccionado' : 'Seleccionar'}
                  </Button>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="text-sm text-muted">
            No se encontraron productos activos.
          </p>
        )
      ) : null}
    </section>
  )
}
