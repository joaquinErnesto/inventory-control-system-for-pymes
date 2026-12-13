import { Link, useParams } from 'react-router'
import { can } from '../../../shared/auth/permissions'
import { useAuth } from '../../../shared/auth/useAuth'
import { Alert } from '../../../shared/components/feedback/Alert'
import { Button } from '../../../shared/components/ui/Button'
import { buttonVariants } from '../../../shared/components/ui/buttonStyles'
import { Icon } from '../../../shared/components/ui/Icon'
import {
  paths,
  productEditPath,
} from '../../../shared/constants/navigation'
import { cn } from '../../../shared/lib/cn'
import { ProductBatchesPanel } from '../components/ProductBatchesPanel'
import { ProductMovementsPanel } from '../components/ProductMovementsPanel'
import { ProductStatusBadge } from '../components/ProductStatusBadge'
import { ProductSummary } from '../components/ProductSummary'
import { productRequestErrorMessage } from '../errors'
import { useCategory } from '../hooks/useCategories'
import { useProduct } from '../hooks/useProductMutations'

function parseProductId(value: string | undefined): number | null {
  if (value === undefined) {
    return null
  }

  const parsed = Number.parseInt(value, 10)

  return Number.isInteger(parsed) && parsed > 0 ? parsed : null
}

export function ProductDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const canWrite = user ? can(user.role, 'catalogs:write') : false

  const productId = parseProductId(id)
  const productQuery = useProduct(productId)
  const categoryQuery = useCategory(productQuery.data?.category_id ?? null)
  const product = productQuery.data

  const backLink = (
    <Link
      to={paths.products}
      className="inline-flex items-center gap-1 text-sm text-muted transition-colors hover:text-ink"
    >
      <span aria-hidden="true">←</span>
      Volver a productos
    </Link>
  )

  return (
    <section className="space-y-6">
      {backLink}

      {productId === null ? (
        <div className="rounded-[8px] border border-line bg-surface p-5">
          <Alert>El producto solicitado no existe.</Alert>
          <Link
            to={paths.products}
            className={cn(buttonVariants(), 'mt-4 h-9 px-3')}
          >
            Volver a productos
          </Link>
        </div>
      ) : productQuery.isError ? (
        <div className="rounded-[8px] border border-line bg-surface p-5">
          <Alert>{productRequestErrorMessage(productQuery.error)}</Alert>
          <Button
            variant="ghost"
            className="mt-3 h-9 border border-line px-3"
            onClick={() => void productQuery.refetch()}
          >
            Reintentar
          </Button>
        </div>
      ) : productQuery.isPending || !product ? (
        <p role="status" className="text-sm text-muted">
          Cargando producto…
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold text-ink">
                  {product.name}
                </h1>
                <ProductStatusBadge isActive={product.is_active} />
              </div>
              <p className="mt-1 font-mono text-xs text-muted">
                {product.sku_or_barcode ?? '—'}
              </p>
            </div>

            {canWrite ? (
              <Link
                to={productEditPath(product.id)}
                className={cn(buttonVariants(), 'h-9 px-4')}
              >
                <Icon name="edit" className="text-[18px]" />
                Editar producto
              </Link>
            ) : null}
          </div>

          <ProductSummary
            product={product}
            categoryName={categoryQuery.data?.name ?? null}
          />

          <ProductBatchesPanel />

          <ProductMovementsPanel productId={product.id} />
        </>
      )}
    </section>
  )
}
