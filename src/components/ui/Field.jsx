import { useId } from 'react'
import { ChevronDown, Search } from 'lucide-react'

const BOX = 'w-full rounded-row border border-field bg-surface px-4 text-base text-ink placeholder:text-ink-3 focus:outline-none focus:border-olive focus:ring-2 focus:ring-olive/20'

const LABEL = 'mb-[7px] block text-sm font-semibold text-ink-2'

// Label above a control. The control carries `id={htmlFor}`.
export function Field({ label, htmlFor, children, className = '' }) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className={LABEL}>{label}</label>
      {children}
    </div>
  )
}

// Label above a set of controls, such as a row of chips.
export function FieldGroup({ label, children, className = '' }) {
  const id = useId()
  return (
    <div role="group" aria-labelledby={id} className={className}>
      <p id={id} className={LABEL}>{label}</p>
      {children}
    </div>
  )
}

export function Input({ className = '', ...rest }) {
  return <input className={`${BOX} h-[50px] ${className}`} {...rest} />
}

export function Textarea({ className = '', ...rest }) {
  return <textarea className={`${BOX} resize-none py-[13px] leading-snug ${className}`} {...rest} />
}

export function Select({ className = '', children, ...rest }) {
  return (
    <span className="relative block">
      <select className={`${BOX} h-[50px] appearance-none pr-10 ${className}`} {...rest}>{children}</select>
      <ChevronDown size={18} aria-hidden="true" className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-2" />
    </span>
  )
}

// White rounded bar with a search glyph. `label` is the accessible name.
export function SearchBar({ label, className = '', ...rest }) {
  return (
    <div className={`flex h-[58px] items-center gap-2.5 rounded-bar border border-hairline bg-surface px-4 focus-within:border-olive ${className}`}>
      <Search size={20} aria-hidden="true" className="shrink-0" />
      <input
        type="search"
        aria-label={label}
        autoComplete="off"
        className="h-full min-w-0 flex-1 bg-transparent text-base text-ink placeholder:text-ink-2 focus:outline-none"
        {...rest}
      />
    </div>
  )
}
