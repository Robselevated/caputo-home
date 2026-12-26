import { Check } from 'lucide-react'

// The round tick on its own, for rows that are one big button.
export function Tick({ checked, size = 26 }) {
  return (
    <span aria-hidden="true" style={{ width: size, height: size }} className={`flex shrink-0 items-center justify-center rounded-full border-2 border-olive text-white ${checked ? 'bg-olive' : ''}`}>
      {checked && <Check size={size * 0.58} strokeWidth={3} />}
    </span>
  )
}

// Round check control with a finger-sized target.
export function CheckCircle({ checked, label, onClick, className = '' }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onClick}
      className={`flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full ${checked ? 'animate-check-off' : ''} ${className}`}
    >
      <Tick checked={checked} />
    </button>
  )
}
