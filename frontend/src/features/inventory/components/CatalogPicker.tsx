import type { CatalogOption } from '../types'
import { requestErrorMessage } from '../../../shared/api/errors'
import { Alert } from '../../../shared/components/feedback/Alert'
import { TextField } from '../../../shared/components/form/TextField'
import { Button } from '../../../shared/components/ui/Button'
import { Icon } from '../../../shared/components/ui/Icon'

type CatalogPickerProps = {
  title: string
  searchLabel: string
  placeholder: string
  idleHint: string
  noResultsLabel: string
  emptySelectionLabel: string
  options: readonly CatalogOption[]
  selected: CatalogOption | null
  query: string
  onQueryChange: (value: string) => void
  onSelect: (option: CatalogOption) => void
  onClear: () => void
  isSearching: boolean
  isPending: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
  fieldError?: string
}

/**
 * Presentational picker shared by the product and supplier lookups. Fetching
 * and debouncing live in the feature-specific pickers.
 */
export function CatalogPicker({
  title,
  searchLabel,
  placeholder,
  idleHint,
  noResultsLabel,
  emptySelectionLabel,
  options,
  selected,
  query,
  onQueryChange,
  onSelect,
  onClear,
  isSearching,
  isPending,
  isError,
  error,
  onRetry,
  fieldError,
}: CatalogPickerProps) {
  return (
    <section aria-label={title} className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-line bg-surface px-3 py-2">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
            {title}
          </p>
          <p className="text-sm font-medium text-ink">
            {selected?.name ?? emptySelectionLabel}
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
        label={searchLabel}
        type="search"
        placeholder={placeholder}
        maxLength={100}
        value={query}
        error={fieldError}
        onChange={(event) => onQueryChange(event.target.value)}
        trailing={
          query ? (
            <button
              type="button"
              aria-label="Limpiar búsqueda"
              className="flex h-6 w-6 items-center justify-center rounded-full text-muted transition-colors hover:text-ink"
              onClick={() => onQueryChange('')}
            >
              <Icon name="close" className="text-[18px]" />
            </button>
          ) : undefined
        }
      />

      {!isSearching ? (
        <p className="text-sm text-muted">{idleHint}</p>
      ) : null}

      {isSearching && isPending ? (
        <p role="status" className="text-sm text-muted">
          Buscando…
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
          <ul className="divide-y divide-line rounded-[6px] border border-line bg-surface">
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
                        ? `Seleccionado ${option.name}`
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
          <p className="text-sm text-muted">{noResultsLabel}</p>
        )
      ) : null}
    </section>
  )
}
