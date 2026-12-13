import { Link, useNavigate, useParams } from 'react-router'
import { Alert } from '../../../shared/components/feedback/Alert'
import { Button } from '../../../shared/components/ui/Button'
import { buttonVariants } from '../../../shared/components/ui/buttonStyles'
import { paths } from '../../../shared/constants/navigation'
import { cn } from '../../../shared/lib/cn'
import { ProductForm } from '../components/ProductForm'
import { EMPTY_PRODUCT_FORM } from '../constants'
import { productRequestErrorMessage } from '../errors'
import { useCategories } from '../hooks/useCategories'
import {
  useCreateProduct,
  useProduct,
  useUpdateProduct,
} from '../hooks/useProductMutations'
import {
  mapProductFormToPayload,
  mapProductToForm,
} from '../mappers'
import type { ProductFormValues } from '../types'

export function ProductFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const isEdit = id !== undefined
  const parsedId = id === undefined ? null : Number.parseInt(id, 10)
  const productId = Number.isInteger(parsedId) && (parsedId ?? 0) > 0
    ? parsedId
    : null
  const invalidId = isEdit && productId === null

  const productQuery = useProduct(productId)
  const categoriesQuery = useCategories()
  const createProduct = useCreateProduct()
  const updateProduct = useUpdateProduct()

  const title = isEdit ? 'Editar producto' : 'Nuevo producto'

  async function handleSubmit(values: ProductFormValues) {
    const payload = mapProductFormToPayload(values)

    if (isEdit && productId !== null) {
      await updateProduct.mutateAsync({ id: productId, payload })
    } else {
      await createProduct.mutateAsync(payload)
    }

    navigate(paths.products)
  }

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
    <section className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-1">
        {backLink}
        <h1 className="text-2xl font-semibold text-ink">{title}</h1>
        <p className="text-sm text-muted">
          {isEdit
            ? 'Actualiza los datos del producto. Los cambios se aplican al guardar.'
            : 'Registra un producto en el catálogo. No añade existencias físicas.'}
        </p>
      </div>

      <div className="rounded-[8px] border border-line bg-surface p-5">
        {invalidId ? (
          <div className="space-y-4">
            <Alert>El producto solicitado no existe.</Alert>
            <Link
              to={paths.products}
              className={cn(buttonVariants(), 'h-9 px-3')}
            >
              Volver a productos
            </Link>
          </div>
        ) : productQuery.isError ? (
          <div className="space-y-4">
            <Alert>{productRequestErrorMessage(productQuery.error)}</Alert>
            <Button
              variant="ghost"
              className="h-9 border border-line px-3"
              onClick={() => void productQuery.refetch()}
            >
              Reintentar
            </Button>
          </div>
        ) : productQuery.isPending && isEdit ? (
          <p role="status" className="text-sm text-muted">
            Cargando producto…
          </p>
        ) : categoriesQuery.isError ? (
          <div className="space-y-4">
            <Alert>No se pudieron cargar las categorías.</Alert>
            <Button
              variant="ghost"
              className="h-9 border border-line px-3"
              onClick={() => void categoriesQuery.refetch()}
            >
              Reintentar
            </Button>
          </div>
        ) : categoriesQuery.isPending ? (
          <p role="status" className="text-sm text-muted">
            Cargando categorías…
          </p>
        ) : (
          <ProductForm
            key={productQuery.data?.id ?? 'new'}
            mode={isEdit ? 'edit' : 'create'}
            defaultValues={
              productQuery.data
                ? mapProductToForm(productQuery.data)
                : EMPTY_PRODUCT_FORM
            }
            categories={categoriesQuery.data?.data ?? []}
            onSubmit={handleSubmit}
          />
        )}
      </div>
    </section>
  )
}
