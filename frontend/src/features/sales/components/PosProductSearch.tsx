import { requestErrorMessage } from '../../../shared/api/errors'
import { Alert } from '../../../shared/components/feedback/Alert'
import { TextField } from '../../../shared/components/form/TextField'
import { Button } from '../../../shared/components/ui/Button'
import type { PosProductOption } from '../types'

type PosProductSearchProps = {
  query: string
  onQueryChange: (value: string) => void
  products: readonly PosProductOption[]
  isSearching: boolean
  isPending: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
  selected: PosProductOption | null
  onSelect: (product: PosProductOption) => void
  onClear: () => void
}

/**
 * `FR-SALES-01`: server-side product search for the POS. The component only
 * renders what `GET /products/search/?q=` returned.
 */
export function PosProductSearch({
  query,
  onQueryChange,
  products,
  isSearching,
  isPending,
  isError,
  error,
  onRetry,
  selected,
  onSelect,
  onClear,
}: PosProductSearchProps) {
  return (
    <section aria-label="Búsqueda de productos" className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-ink">Productos</h2>
        <p className="mt-1 text-sm text-muted">
          Busca por nombre, SKU o descripción.
        </p>
      </div>

      <TextField
        label="Buscar productos"
        type="search"
        value={query}
        placeholder="Nombre, SKU o descripción"
        maxLength={100}
        onChange={(event) => onQueryChange(event.target.value)}
      />

      {!isSearching ? (
        <p className="text-sm text-muted">
          Escribe para buscar productos activos.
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
        products.length > 0 ? (
          <ul
            aria-label="Productos encontrados"
            className="divide-y divide-line rounded-[6px] border border-line bg-surface"
          >
            {products.map((product) => {
              const isSelected = product.id === selected?.id
              const detail =
                [product.sku, product.unitLabel]
                  .filter((part): part is string => Boolean(part))
                  .join(' · ') || '—'

              return (
                <li
                  key={product.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5"
                >
                  <div>
                    <p className="text-sm font-medium text-ink">
                      {product.name}
                    </p>
                    <p className="font-mono text-xs text-muted">{detail}</p>
                  </div>
                  <Button
                    variant="ghost"
                    className="h-8 border border-line px-3 text-sm text-palm"
                    aria-label={
                      isSelected
                        ? `Producto seleccionado ${product.name}`
                        : `Seleccionar ${product.name}`
                    }
                    disabled={isSelected}
                    onClick={() => onSelect(product)}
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

      {selected ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-line bg-surface px-3 py-2">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
              Producto seleccionado
            </p>
            <p className="text-sm font-medium text-ink">{selected.name}</p>
            <p className="font-mono text-xs text-muted">
              {selected.sku ?? '—'} · {selected.unitLabel}
            </p>
          </div>
          <Button
            variant="ghost"
            className="h-8 border border-line px-3 text-sm"
            aria-label="Quitar producto"
            onClick={onClear}
          >
            Quitar
          </Button>
        </div>
      ) : null}
    </section>
  )
}
