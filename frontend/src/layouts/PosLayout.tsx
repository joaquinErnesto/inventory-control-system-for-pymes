import { Outlet } from 'react-router'
import { PosCart } from '../features/sales/components/PosCart'
import { PosCartProvider } from '../features/sales/hooks/PosCartProvider'

/**
 * `FR-SHELL-04`: the POS keeps a two-column shell outside `AppLayout`. The
 * aside hosts the current sale (`FR-SALES-02`).
 */
export function PosLayout() {
  return (
    <PosCartProvider>
      <div className="min-h-dvh bg-paper">
        <div className="grid min-h-dvh grid-cols-1 lg:grid-cols-[minmax(0,1fr)_420px]">
          <main className="min-w-0 p-6">
            <Outlet />
          </main>
          <aside
            aria-label="Venta actual"
            className="hidden border-l border-line bg-surface p-6 lg:block"
          >
            <PosCart />
          </aside>
        </div>
      </div>
    </PosCartProvider>
  )
}
