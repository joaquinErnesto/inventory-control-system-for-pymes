import { useMemo, useState } from 'react'
import { useDebouncedValue } from '../../../shared/hooks/useDebouncedValue'
import { RECEIVE_SEARCH_DEBOUNCE_MS } from '../constants'
import { useSupplierSearch } from '../hooks/useReceiveBatch'
import type { CatalogOption } from '../types'
import { CatalogPicker } from './CatalogPicker'

type SupplierPickerProps = {
  value: CatalogOption | null
  onChange: (value: CatalogOption | null) => void
  error?: string
}

export function SupplierPicker({
  value,
  onChange,
  error,
}: SupplierPickerProps) {
  const [query, setQuery] = useState('')
  const debouncedQuery = useDebouncedValue(
    query.trim(),
    RECEIVE_SEARCH_DEBOUNCE_MS,
  )
  const results = useSupplierSearch(debouncedQuery)

  const options = useMemo<CatalogOption[]>(
    () =>
      (results.data?.data ?? []).map((supplier) => ({
        id: supplier.id,
        name: supplier.name,
        detail: supplier.contact_person ?? supplier.phone,
      })),
    [results.data],
  )

  function handleSelect(option: CatalogOption) {
    onChange(option)
    setQuery('')
  }

  return (
    <CatalogPicker
      title="Proveedor"
      searchLabel="Buscar proveedor"
      placeholder="Nombre, contacto, teléfono o correo"
      idleHint="Opcional: puedes recibir inventario sin proveedor."
      noResultsLabel="No se encontraron proveedores."
      emptySelectionLabel="Sin proveedor (opcional)"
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
