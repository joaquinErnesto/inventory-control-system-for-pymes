import { useMemo, useState } from 'react'
import { useDebouncedValue } from '../../../shared/hooks/useDebouncedValue'
import { POS_SEARCH_DEBOUNCE_MS } from '../constants'
import { PosProductSearch } from '../components/PosProductSearch'
import { SellableBatchList } from '../components/SellableBatchList'
import {
  usePosProductSearch,
  useSellableBatches,
} from '../hooks/usePos'
import { usePosCart } from '../hooks/usePosCart'
import type { PosProductOption, SellableBatchRow } from '../types'

/**
 * `FR-SALES-01`: the POS entry point. It searches products on the server and
 * then loads the selected product's sellable batches from `GET /batches` with
 * `product_id` and `has_stock=true` (B2). `FR-SALES-02`: adding a batch sends
 * its own selling price to the cart, where it is read-only.
 */
export function PosPage() {
  const [query, setQuery] = useState('')
  const [selectedProduct, setSelectedProduct] =
    useState<PosProductOption | null>(null)

  const cart = usePosCart()

  const debouncedQuery = useDebouncedValue(
    query.trim(),
    POS_SEARCH_DEBOUNCE_MS,
  )
  const isSearching = debouncedQuery.length > 0

  const products = usePosProductSearch(debouncedQuery)
  const batches = useSellableBatches(selectedProduct?.id ?? null)

  const quantitiesInCart = useMemo(
    () =>
      Object.fromEntries(
        cart.lines.map((line) => [line.batchId, line.quantity]),
      ),
    [cart.lines],
  )

  function handleQueryChange(value: string) {
    setQuery(value)

    if (selectedProduct) {
      setSelectedProduct(null)
    }
  }

  function handleAddToSale(batch: SellableBatchRow) {
    if (!selectedProduct) {
      return
    }

    cart.addBatch(selectedProduct, batch)
  }

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-ink">Punto de venta</h1>
        <p className="mt-1 text-sm text-muted">
          Busca un producto, elige un lote y agrégalo a la venta.
        </p>
      </header>

      <div className="grid gap-6 xl:grid-cols-2">
        <PosProductSearch
          query={query}
          onQueryChange={handleQueryChange}
          products={products.data ?? []}
          isSearching={isSearching}
          isPending={products.isPending}
          isError={products.isError}
          error={products.error}
          onRetry={() => void products.refetch()}
          selected={selectedProduct}
          onSelect={setSelectedProduct}
          onClear={() => setSelectedProduct(null)}
        />

        <SellableBatchList
          productName={selectedProduct?.name ?? null}
          batches={batches.data ?? []}
          quantitiesInCart={quantitiesInCart}
          isPending={batches.isPending}
          isError={batches.isError}
          error={batches.error}
          onRetry={() => void batches.refetch()}
          onAddToSale={handleAddToSale}
        />
      </div>
    </section>
  )
}
