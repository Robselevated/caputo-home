import { Link } from 'react-router'
import { Settings } from 'lucide-react'
import { iconButtonClass } from './IconButton'

// Tab title + one-line subtitle, the settings gear, and one round action.
export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="flex items-center gap-1">
      <div className="min-w-0 flex-1">
        <h1 className="font-heading text-[34px] font-extrabold leading-[1.05] tracking-[-0.03em] text-olive-dark">{title}</h1>
        {subtitle && <p className="mt-[5px] text-[15px] text-ink-2">{subtitle}</p>}
      </div>
      <Link to="/settings" aria-label="Settings" className={`h-[46px] w-[46px] ${iconButtonClass('plain')}`}>
        <Settings size={21} aria-hidden="true" />
      </Link>
      {action}
    </div>
  )
}
