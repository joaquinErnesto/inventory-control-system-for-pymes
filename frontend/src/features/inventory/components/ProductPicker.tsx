import { useMemo, useState } from 'react'
import { UNIT_LABELS } from '../../../shared/constants/enums'
import { useDebouncedValue } from '../../../shared/hooks/useDebouncedValue'
import { RECEIVE_SEARCH_DEBOUNCE_MS } from '../constants'
import { useProductSearch } from '../hooks/useReceiveBatch'
import type { CatalogOption } from '../types'
import { CatalogPicker } from './CatalogPicker'

type ProductPickerProps = {
  value: CatalogOption | null
  onChange: (value: CatalogOption | null) => void
  error?: string
}

export function ProductPicker({ value, onChange, error }: ProductPickerProps) {
  const [query, setQuery] = useState('')
  const debouncedQuery = useDebouncedValue(
    query.trim(),
    RECEIVE_SEARCH_DEBOUNCE_MS,
  )
  const results = useProductSearch(debouncedQuery)

  const options = useMemo<CatalogOption[]>(
    () =>
      (results.data?.data ?? []).map((product) => {
        const unit = UNIT_LABELS[product.unit_of_measure] ?? null
        const detail = [product.sku_or_barcode, unit]
          .filter((part): part is string => Boolean(part))
          .join(' · ')

        return {
          id: product.id,
          name: product.name,
          detail: detail || null,
        }
      }),
    [results.data],
  )

  function handleSelect(option: CatalogOption) {
    onChange(option)
    setQuery('')
  }

  return (
    <CatalogPicker
      title="Producto"
      searchLabel="Buscar producto"
      placeholder="Nombre, SKU o descripción"
      idleHint="Busca y selecciona el producto que entra al almacén."
      noResultsLabel="No se encontraron productos activos."
      emptySelectionLabel="Sin producto seleccionado"
      fieldError={error}
      options={options}
      selected={value}
      query={query}
      onQueryChange={setQuery}
      onSelect={handleSelect}
      onClear={() => onChange(null)}
      isSearching={debouncedQuery.length > 0}
      isPending={results.isPending}
      isError={results.isError}
      error={results.error}
      onRetry={() => void results.refetch()}
    />
  )
}
