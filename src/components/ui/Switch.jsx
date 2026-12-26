export function Switch({ checked, label, onChange, disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="flex h-11 w-14 shrink-0 items-center disabled:opacity-50"
    >
      <span className={`block h-8 w-14 rounded-full p-1 transition-colors ${checked ? 'bg-olive' : 'bg-off'}`}>
        <span className={`block h-6 w-6 rounded-full bg-white transition-transform ${checked ? 'translate-x-6' : ''}`} />
      </span>
    </button>
  )
}
