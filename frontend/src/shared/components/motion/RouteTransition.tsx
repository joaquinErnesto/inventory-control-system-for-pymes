import type { PropsWithChildren } from 'react'
import { useLocation } from 'react-router'

/**
 * `FR-UI-09`: remounts the route content on pathname changes so the shared
 * `.motion-route` animation replays. Query-string changes (filters, pagination)
 * keep the same pathname and do not replay it.
 */
export function RouteTransition({ children }: PropsWithChildren) {
  const { pathname } = useLocation()

  return (
    <div key={pathname} className="motion-route">
      {children}
    </div>
  )
}
