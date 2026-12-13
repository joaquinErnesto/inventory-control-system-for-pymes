import type { ReactNode } from 'react'
import { UNIT_LABELS } from '../../../shared/constants/enums'
import { formatCount } from '../../../shared/lib/counts'
import { formatDateTime } from '../../../shared/lib/dates'
import { formatMoney } from '../../../shared/lib/money'
import type { ProductDto } from '../types'

type ProductSummaryProps = {
  product: ProductDto
  categoryName: string | null
}

type SummaryItemProps = {
  label: string
  children: ReactNode
  hint?: string
}

function SummaryItem({ label, children, hint }: SummaryItemProps) {
  return (
    <div>
      <dt className="font-mono text-[11px] uppercase tracking-wider text-muted">
        {label}
      </dt>
      <dd className="mt-1 text-sm text-ink">{children}</dd>
      {hint ? <p className="mt-0.5 text-xs text-muted">{hint}</p> : null}
    </div>
  )
}

export function ProductSummary({ product, categoryName }: ProductSummaryProps) {
  return (
    <section
      aria-labelledby="product-summary-title"
      className="rounded-[8px] border border-line bg-surface p-5"
    >
      <h2
        id="product-summary-title"
        className="text-base font-semibold text-ink"
      >
        Ficha del producto
      </h2>

      <dl className="mt-4 grid gap-4 sm:grid-cols-2">
        <SummaryItem label="Categoría">{categoryName ?? '—'}</SummaryItem>
        <SummaryItem label="Unidad de medida">
          {UNIT_LABELS[product.unit_of_measure] ?? '—'}
        </SummaryItem>
        <SummaryItem label="Precio base">
          <span className="font-mono">{formatMoney(product.base_price)}</span>
        </SummaryItem>
        <SummaryItem label="Mínimo de existencias">
          <span className="font-mono">
            {formatCount(product.min_stock_threshold)}
          </span>
        </SummaryItem>
        <SummaryItem label="Stock" hint="Las existencias por producto aún no están disponibles.">
          <span className="font-mono text-muted">—</span>
        </SummaryItem>
        <SummaryItem label="Registrado">
          {formatDateTime(product.created_at)}
        </SummaryItem>
      </dl>

      <div className="mt-5 border-t border-line pt-4">
        <h3 className="font-mono text-[11px] uppercase tracking-wider text-muted">
          Descripción
        </h3>
        <p className="mt-1 whitespace-pre-line text-sm text-ink">
          {product.description?.trim() ? product.description : '—'}
        </p>
      </div>
    </section>
  )
}
