import type { PropsWithChildren } from 'react'
import { Icon } from '../shared/components/ui/Icon'

const LEDGER_LINES = ['w-full', 'w-[86%]', 'w-[93%]'] as const

export function AuthLayout({ children }: PropsWithChildren) {
  return (
    <div className="flex min-h-dvh bg-paper">
      <aside className="hidden w-[55%] flex-col justify-between border-r border-[#10332A] bg-palm-dark p-16 text-paper lg:flex">
        <div>
          <div className="flex items-center gap-3">
            <Icon name="inventory_2" className="text-2xl" />
            <p className="text-2xl font-bold tracking-tight">Baracoa Inventario</p>
          </div>
          <p className="mt-1 pl-9 text-xs text-paper/70">Control de inventario</p>
        </div>

        <div className="max-w-[520px]">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-mango" />
            <span className="font-mono text-xs uppercase tracking-wider text-paper/80">
              Libro auxiliar de existencias
            </span>
          </div>

          <div aria-hidden="true" className="mt-6 space-y-3">
            {LEDGER_LINES.map((width) => (
              <div
                key={width}
                className="rounded-lg border border-line bg-surface p-4 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div className="h-2.5 w-24 rounded-sm bg-line" />
                  <div className="h-4 w-16 rounded bg-mango/20" />
                </div>
                <div className="mt-3 h-2 w-full overflow-hidden rounded-sm bg-[#ECE7DC]">
                  <div className={`h-full bg-mango/70 ${width}`} />
                </div>
              </div>
            ))}
          </div>

          <h2 className="mt-12 text-[32px] font-semibold leading-tight tracking-tight">
            Controla lo que entra. Sabes lo que sale.
          </h2>
          <p className="mt-2 text-base leading-relaxed text-paper/80">
            Un inventario claro para negocios que trabajan todos los días.
          </p>
        </div>

        <p className="font-mono text-xs text-paper/70">Baracoa Inventario · v1.0</p>
      </aside>

      <main className="flex min-h-dvh flex-1 flex-col justify-between px-6 py-10 sm:px-16">
        <div className="flex justify-end text-xs font-mono text-muted">
          <span>Acceso de personal autorizado</span>
        </div>

        <div className="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center py-10">
          {children}
        </div>

        <p className="text-center text-xs text-muted">
          ¿Problemas para entrar? Contacta al administrador.
        </p>
      </main>
    </div>
  )
}
