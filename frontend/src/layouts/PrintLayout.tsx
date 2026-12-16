import { Outlet } from 'react-router'

/**
 * `FR-SALES-07`: the print shell has no sidebar, no actions and no outer
 * padding, so a receipt prints alone on A4 or on a ticket. Screen-only chrome
 * is removed by the `print:hidden` utility on each action inside the page.
 */
export function PrintLayout() {
  return (
    <div className="min-h-dvh bg-paper print:min-h-0 print:bg-white">
      <main className="mx-auto w-full max-w-[520px] px-6 py-10 print:max-w-none print:p-0">
        <Outlet />
      </main>
    </div>
  )
}
