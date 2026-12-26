import { Link, useLocation } from 'react-router'
import { ShoppingCart, Refrigerator, CalendarDays, BookOpen, Heart } from 'lucide-react'

export const isKitchenPath = (p) => /^\/(kitchen|fridge|freezer|pantry)(\/|$)/.test(p)

const TABS = [
  { to: '/grocery', label: 'Grocery', Icon: ShoppingCart, match: (p) => p.startsWith('/grocery') },
  { to: '/kitchen', label: 'Kitchen', Icon: Refrigerator, match: isKitchenPath },
  { to: '/planning', label: 'Planning', Icon: CalendarDays, match: (p) => p.startsWith('/planning') },
  { to: '/cookbook', label: 'Cookbook', Icon: BookOpen, match: (p) => p.startsWith('/cookbook') },
  { to: '/date-night', label: 'Date Night', Icon: Heart, match: (p) => p.startsWith('/date-night') },
]

export default function BottomNav() {
  const { pathname } = useLocation()
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-50 border-t border-hairline bg-surface">
      <div className="mx-auto grid max-w-md grid-cols-5 px-2.5 pt-2 pb-[max(env(safe-area-inset-bottom,0px),0.75rem)]">
        {TABS.map(({ to, label, Icon, match }) => {
          const isActive = match(pathname)
          return (
            <Link
              key={to}
              to={to}
              aria-current={isActive ? 'page' : undefined}
              className={`flex min-h-[50px] flex-col items-center justify-center gap-1 whitespace-nowrap text-xs transition-colors ${
                isActive ? 'font-bold text-olive-dark' : 'font-medium text-ink-2'
              }`}
            >
              <span className={`rounded-row px-3.5 py-1 transition-colors ${isActive ? 'bg-olive-tint' : ''}`}>
                <Icon size={22} aria-hidden="true" />
              </span>
              {label}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
