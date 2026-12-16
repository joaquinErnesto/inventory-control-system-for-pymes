import type { PropsWithChildren } from 'react'
import { Outlet } from 'react-router'
import { UserMenu } from '../features/auth/components/UserMenu'
import { KeyboardShortcuts } from '../shared/components/shortcuts/KeyboardShortcuts'
import { RouteTransition } from '../shared/components/motion/RouteTransition'
import { AppBreadcrumb } from '../shared/components/navigation/AppBreadcrumb'
import { AppNavigation } from '../shared/components/navigation/AppNavigation'
import { MobileMenu } from '../shared/components/navigation/MobileMenu'
import { Icon } from '../shared/components/ui/Icon'

export function AppLayout({ children }: PropsWithChildren) {
  return (
    <div className="min-h-dvh bg-paper">
      <aside
        aria-label="Barra lateral"
        className="fixed inset-y-0 left-0 z-40 hidden w-[240px] flex-col border-r border-[#1E5B4B]/60 bg-palm-dark text-paper lg:flex"
      >
        <div className="shrink-0 border-b border-[#1E5B4B]/50 p-4">
          <div className="flex items-center gap-2">
            <Icon name="inventory_2" className="text-xl text-[#97d3be]" />
            <p className="text-[17px] font-bold tracking-tight">Baracoa Inventario</p>
          </div>
          <div className="mt-1 flex items-center justify-between text-[#95d1bc]">
            <span className="text-[10px] font-semibold uppercase tracking-[0.06em]">
              Control de existencias
            </span>
            <span className="font-mono text-[10px] opacity-80">BA-CU</span>
          </div>
        </div>

        <AppNavigation />
      </aside>

      <div className="lg:pl-[240px]">
        <header className="fixed inset-x-0 top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-line bg-surface px-6 lg:left-[240px]">
          <div className="flex min-w-0 items-center gap-3">
            <MobileMenu />
            <div className="flex items-center gap-2 lg:hidden">
              <Icon name="inventory_2" className="text-palm" />
              <span className="text-sm font-semibold text-ink">Baracoa Inventario</span>
            </div>
            <div className="hidden min-w-0 lg:block">
              <AppBreadcrumb />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <KeyboardShortcuts />
            <UserMenu />
          </div>
        </header>

        <main className="min-h-dvh pt-16">
          <div className="mx-auto w-full max-w-[1600px] p-6">
            <RouteTransition>{children ?? <Outlet />}</RouteTransition>
          </div>
        </main>
      </div>
    </div>
  )
}
