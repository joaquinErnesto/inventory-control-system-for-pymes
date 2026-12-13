export function ProductBatchesPanel() {
  return (
    <section
      aria-labelledby="product-batches-title"
      className="rounded-[8px] border border-line bg-surface p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="product-batches-title"
          className="text-base font-semibold text-ink"
        >
          Lotes
        </h2>
        <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
          No disponible
        </span>
      </div>

      <p className="mt-3 font-mono text-lg text-muted">—</p>
      <p className="mt-1 text-sm text-muted">
        El backend ya permite filtrar los lotes por producto; este panel se
        habilitará con el incremento de inventario.
      </p>
    </section>
  )
}
