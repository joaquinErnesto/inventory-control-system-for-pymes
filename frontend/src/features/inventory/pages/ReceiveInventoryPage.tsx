import { ReceiveBatchForm } from '../components/ReceiveBatchForm'

export function ReceiveInventoryPage() {
  return (
    <section className="space-y-6">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
          Entrada de almacén
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-ink">
          Recibir inventario
        </h1>
        <p className="mt-1 text-sm text-muted">
          Cada entrada crea un lote con su costo, precio de venta y vencimiento.
        </p>
      </div>

      <ReceiveBatchForm />
    </section>
  )
}
