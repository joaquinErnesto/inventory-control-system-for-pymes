import { NavLink } from 'react-router'
import { useAuth } from '../../auth/useAuth'
import { visibleNavigation } from '../../constants/navigation'
import { cn } from '../../lib/cn'
import { Icon } from '../ui/Icon'

type AppNavigationProps = {
  onNavigate?: () => void
}

export function AppNavigation({ onNavigate }: AppNavigationProps) {
  const { user } = useAuth()

  if (!user) {
    return null
  }

  const sections = visibleNavigation(user.role)

  return (
    <nav aria-label="Navegación principal" className="flex-1 overflow-y-auto px-2 py-3">
      {sections.map((section) => (
        <div key={section.label} className="mb-3 last:mb-0">
          <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#95d1bc]/70">
            {section.label}
          </p>
          <ul className="space-y-0.5">
            {section.items.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2 border-l-[3px] py-1.5 pl-2 pr-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#97d3be]/40',
                      isActive
                        ? 'border-[#97d3be] bg-palm font-semibold text-paper'
                        : 'border-transparent text-paper/85 hover:bg-palm/50 hover:text-paper',
                    )
                  }
                >
                  <Icon name={item.icon} className="text-[18px]" />
                  <span>{item.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )
}
