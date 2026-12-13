import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '../../../shared/api/queryKeys'
import {
  fetchBatch,
  fetchBatchAudit,
  fetchProductById,
  fetchSupplierById,
} from '../services/inventoryService'
import type { InventoryBatchDto } from '../types'

/**
 * FR-INV-05: the reception flow navigates to `GET /batches/{id}`.
 */
export function useBatchDetail(id: number | null) {
  return useQuery({
    queryKey: queryKeys.batches.detail(id ?? 0),
    queryFn: () => fetchBatch(id ?? 0),
    enabled: id !== null,
  })
}

/**
 * FR-INV-06: product and supplier names are resolved by ID instead of relying
 * on the 100-row catalog cap used by the list (B3).
 */
export function useBatchRelatedNames(batch: InventoryBatchDto | undefined) {
  const productId = batch?.product_id ?? null
  const supplierId = batch?.supplier_id ?? null

  const product = useQuery({
    queryKey: queryKeys.products.name(productId ?? 0),
    queryFn: () => fetchProductById(productId ?? 0),
    enabled: productId !== null,
  })

  const supplier = useQuery({
    queryKey: queryKeys.suppliers.name(supplierId ?? 0),
    queryFn: () => fetchSupplierById(supplierId ?? 0),
    enabled: supplierId !== null,
  })

  return {
    productName: product.data?.name ?? null,
    supplierName: supplier.data?.name ?? null,
  }
}

/**
 * FR-INV-06: the audit endpoint is admin-only, so callers pass `null` for
 * other roles and the query never runs.
 */
export function useBatchAudit(batchId: number | null) {
  return useQuery({
    queryKey: queryKeys.reports.batchAudit(batchId ?? 0),
    queryFn: () => fetchBatchAudit(batchId ?? 0),
    enabled: batchId !== null,
  })
}
