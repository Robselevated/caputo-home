// Fridge | Freezer | Pantry | Home style switcher.
export function SegmentedControl({ label, options, value, onChange }) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="grid gap-1 rounded-bar bg-control p-1"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((o) => {
        const selected = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(o.value)}
            className={`h-11 rounded-sm2 text-sm font-semibold transition-colors ${selected ? 'bg-surface text-olive-dark' : 'text-ink-2'}`}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
