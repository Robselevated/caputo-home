// Chip: a filter, or one choice out of a few. 44px tall.
export function Pill({ active = false, className = '', children, ...rest }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={`h-11 shrink-0 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-colors ${active ? 'bg-olive text-white' : 'bg-control text-ink'} ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}

// One choice from a list, as chips. `scroll` keeps long lists on one swipeable
// line; otherwise they wrap.
export function PillGroup({ options, value, onChange, scroll = false, labelOf = (o) => o }) {
  return (
    <div className={scroll ? '-mx-5 flex gap-2 overflow-x-auto px-5 no-scrollbar' : 'flex flex-wrap gap-2'}>
      {options.map(o => (
        <Pill key={o} active={o === value} onClick={() => onChange(o)}>{labelOf(o)}</Pill>
      ))}
    </div>
  )
}
