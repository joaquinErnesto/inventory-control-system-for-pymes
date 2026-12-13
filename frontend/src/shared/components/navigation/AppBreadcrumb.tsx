import { useLocation } from 'react-router'
import { navigationLocation } from '../../constants/navigation'
import { Icon } from '../ui/Icon'

export function AppBreadcrumb() {
  const { pathname } = useLocation()
  const location = navigationLocation(pathname)

  if (!location) {
    return null
  }

  return (
    <nav aria-label="Migas de pan" className="min-w-0">
      <ol className="flex min-w-0 items-center gap-2 text-sm">
        <li className="shrink-0 text-muted">{location.section}</li>
        <li aria-hidden="true" className="shrink-0 text-muted/60">
          <Icon name="chevron_right" className="text-base" />
        </li>
        <li className="min-w-0">
          <span
            aria-current="page"
            className="block truncate font-semibold text-ink"
          >
            {location.label}
          </span>
        </li>
      </ol>
    </nav>
  )
}
