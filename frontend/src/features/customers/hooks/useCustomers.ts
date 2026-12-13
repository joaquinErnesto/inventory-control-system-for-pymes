import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { invalidateForMutation } from '../../../shared/api/invalidation'
import {
  queryKeys,
  type SearchParams,
  type SortedListParams,
} from '../../../shared/api/queryKeys'
import { CUSTOMER_SEARCH_LIMIT } from '../constants'
import {
  mapCustomerFormToPayload,
  mapCustomers,
  mapCustomerToSummary,
} from '../mappers'
import {
  createCustomer,
  deleteCustomer,
  fetchCustomers,
  searchCustomers,
  updateCustomer,
} from '../services/customersService'
import type { CustomerFormValues } from '../types'

export type CustomerListSource =
  | { mode: 'list'; params: SortedListParams }
  | { mode: 'search'; params: SearchParams }

function requestCustomers(source: CustomerListSource) {
  return source.mode === 'search'
    ? searchCustomers(source.params)
    : fetchCustomers(source.params)
}

export function useCustomers(source: CustomerListSource) {
  const queryKey =
    source.mode === 'search'
      ? queryKeys.customers.search(source.params)
      : queryKeys.customers.list(source.params)

  return useQuery({
    queryKey,
    queryFn: () => requestCustomers(source),
    select: mapCustomers,
    placeholderData: keepPreviousData,
  })
}

/**
 * `FR-CUST-02`: the POS-style flow reuses `GET /customers/search/` with the
 * 50-result cap instead of a new endpoint.
 */
export function useCustomerSearch(query: string) {
  const params: SearchParams = {
    q: query,
    skip: 0,
    limit: CUSTOMER_SEARCH_LIMIT,
  }

  return useQuery({
    queryKey: queryKeys.customers.search(params),
    queryFn: () => searchCustomers(params),
    select: (response) => response.data.map(mapCustomerToSummary),
    enabled: query.length > 0,
    placeholderData: keepPreviousData,
  })
}

function useInvalidateCustomers() {
  const queryClient = useQueryClient()

  return function invalidateCustomers() {
    void invalidateForMutation(queryClient, 'customer')
  }
}

export function useCreateCustomer() {
  const invalidateCustomers = useInvalidateCustomers()

  return useMutation({
    mutationFn: (values: CustomerFormValues) =>
      createCustomer(mapCustomerFormToPayload(values)),
    onSuccess: invalidateCustomers,
  })
}

export function useUpdateCustomer() {
  const invalidateCustomers = useInvalidateCustomers()

  return useMutation({
    mutationFn: ({ id, values }: { id: number; values: CustomerFormValues }) =>
      updateCustomer(id, mapCustomerFormToPayload(values)),
    onSuccess: invalidateCustomers,
  })
}

export function useDeleteCustomer() {
  const invalidateCustomers = useInvalidateCustomers()

  return useMutation({
    mutationFn: (id: number) => deleteCustomer(id),
    onSuccess: invalidateCustomers,
  })
}
