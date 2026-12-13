import { LossForm } from '../components/LossForm'

/**
 * `FR-LOSS-02`: the loss entry screen. It only composes the header and the
 * form; searching, validation and the mutation live in the form and its hooks.
 */
export function RecordLossPage() {
  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-ink">Registrar pérdida</h1>
        <p className="mt-1 text-sm text-muted">
          Selecciona el producto y el lote, indica la cantidad perdida y el
          motivo. El stock se descuenta al confirmar.
        </p>
      </header>

      <LossForm />
    </section>
  )
}
