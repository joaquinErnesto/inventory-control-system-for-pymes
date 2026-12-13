import type { ReceiveSummary as ReceiveSummaryModel } from '../types'

type ReceiveSummaryProps = {
  productName: string | null
  summary: ReceiveSummaryModel
}

type SummaryRowProps = {
  label: string
  value: string
  emphasis?: boolean
}

function SummaryRow({ label, value, emphasis = false }: SummaryRowProps) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2">
      <dt className="text-sm text-muted">{label}</dt>
      <dd
        className={
          emphasis
            ? 'font-mono text-base font-semibold text-ink'
            : 'font-mono text-sm text-ink'
        }
      >
        {value}
      </dd>
    </div>
  )
}

/**
 * FR-INV-04: presentation only. Every value arrives already derived from the
 * form state; this component never invents a total.
 */
export function ReceiveSummary({ productName, summary }: ReceiveSummaryProps) {
  return (
    <section
      aria-labelledby="receive-summary-title"
      className="rounded-[8px] border border-line bg-surface p-4 xl:sticky xl:top-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="receive-summary-title"
          className="text-base font-semibold text-ink"
        >
          Resumen de la entrada
        </h2>
        <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
          Calculado
        </span>
      </div>

      <p className="mt-3 font-mono text-[11px] uppercase tracking-wider text-muted">
        Producto
      </p>
      <p className="text-sm font-medium text-ink">{productName ?? '—'}</p>

      <dl className="mt-4 divide-y divide-line border-y border-line">
        <SummaryRow label="Cantidad a ingresar" value={summary.quantityLabel} />
        <SummaryRow label="Costo unitario" value={summary.unitCostLabel} />
        <SummaryRow
          label="Inversión total del lote"
          value={summary.totalInvestmentLabel}
          emphasis
        />
        <SummaryRow
          label="Margen bruto unitario"
          value={summary.unitMarginLabel}
        />
        <SummaryRow label="Margen sobre venta" value={summary.marginPercentLabel} />
      </dl>

      <p className="mt-3 text-xs text-muted">
        Se calcula con la cantidad y los importes escritos en el formulario. No
        se guarda como dato del lote.
      </p>
    </section>
  )
}
