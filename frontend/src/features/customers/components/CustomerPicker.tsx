import { useState } from 'react'
import { requestErrorMessage } from '../../../shared/api/errors'
import { Alert } from '../../../shared/components/feedback/Alert'
import { TextField } from '../../../shared/components/form/TextField'
import { Button } from '../../../shared/components/ui/Button'
import { Icon } from '../../../shared/components/ui/Icon'
import { useDebouncedValue } from '../../../shared/hooks/useDebouncedValue'
import { CUSTOMER_SEARCH_DEBOUNCE_MS } from '../constants'
import { useCustomerSearch } from '../hooks/useCustomers'
import type { CustomerSummary } from '../types'
import { OccasionalCustomerForm } from './OccasionalCustomerForm'

type CustomerPickerProps = {
  value: CustomerSummary | null
  onChange: (customer: CustomerSummary | null) => void
  canCreate: boolean
}

/**
 * `FR-CUST-02`: reuses `GET /customers/search/?q=` so a sale can pick a
 * registered customer or create an occasional one without leaving the flow.
 */
export function CustomerPicker({
  value,
  onChange,
  canCreate,
}: CustomerPickerProps) {
  const [query, setQuery] = useState('')
  const [isCreating, setIsCreating] = useState(false)

  const debouncedQuery = useDebouncedValue(
    query.trim(),
    CUSTOMER_SEARCH_DEBOUNCE_MS,
  )
  const results = useCustomerSearch(debouncedQuery)
  const customers = results.data ?? []
  const isSearching = debouncedQuery.length > 0

  function handleCreated(customer: CustomerSummary) {
    setIsCreating(false)
    setQuery('')
    onChange(customer)
  }

  return (
    <section className="space-y-3" aria-label="Selección de cliente">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-line bg-surface px-3 py-2">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
            Cliente
          </p>
          <p className="text-sm font-medium text-ink">
            {value ? value.name : 'Cliente ocasional'}
          </p>
          {value ? (
            <p className="font-mono text-xs text-muted">
              {value.identificationNumber ?? value.phone ?? `#${value.id}`}
            </p>
          ) : null}
        </div>

        {value ? (
          <Button
            variant="ghost"
            className="h-8 border border-line px-3 text-sm"
            onClick={() => onChange(null)}
          >
            Quitar
          </Button>
        ) : null}
      </div>

      <TextField
        label="Buscar cliente"
        type="search"
        placeholder="Nombre, identificación o teléfono"
        maxLength={100}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />

      {!isSearching ? (
        <p className="text-sm text-muted">
          Escribe para buscar un cliente registrado.
        </p>
      ) : null}

      {isSearching && results.isPending ? (
        <p role="status" className="text-sm text-muted">
          Buscando clientes…
        </p>
      ) : null}

      {isSearching && results.isError ? (
        <div className="space-y-2">
          <Alert>{requestErrorMessage(results.error)}</Alert>
          <Button
            variant="ghost"
            className="h-8 px-0 text-sm text-palm"
            onClick={() => void results.refetch()}
          >
            Reintentar
          </Button>
        </div>
      ) : null}

      {isSearching && !results.isPending && !results.isError ? (
        customers.length > 0 ? (
          <ul className="divide-y divide-line rounded-[6px] border border-line bg-surface">
            {customers.map((customer) => (
              <li
                key={customer.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
              >
                <div>
                  <p className="text-sm font-medium text-ink">{customer.name}</p>
                  <p className="font-mono text-xs text-muted">
                    {customer.identificationNumber ?? customer.phone ?? '—'}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  className="h-8 border border-line px-3 text-sm text-palm"
                  aria-label={
                    customer.id === value?.id
                      ? `Seleccionado ${customer.name}`
                      : `Seleccionar ${customer.name}`
                  }
                  disabled={customer.id === value?.id}
                  onClick={() => onChange(customer)}
                >
                  {customer.id === value?.id ? 'Seleccionado' : 'Seleccionar'}
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">No se encontraron clientes.</p>
        )
      ) : null}

      {canCreate ? (
        isCreating ? (
          <OccasionalCustomerForm
            onCreated={handleCreated}
            onCancel={() => setIsCreating(false)}
          />
        ) : (
          <Button
            variant="ghost"
            className="h-8 border border-line px-3 text-sm"
            onClick={() => setIsCreating(true)}
          >
            <Icon name="person_add" className="text-[18px]" />
            Nuevo cliente ocasional
          </Button>
        )
      ) : (
        <p className="text-xs text-muted">
          Solo un administrador puede registrar clientes nuevos.
        </p>
      )}
    </section>
  )
}
