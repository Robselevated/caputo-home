import { Minus, Plus } from 'lucide-react'

const DOT = 'flex h-8 w-8 items-center justify-center rounded-full'
const step = (value, delta) => Math.max(0, Math.round(((Number(value) || 0) + delta) * 100) / 100)

// Label on the left, stepper on the right for a form. The number in the middle
// can still be typed, so half a pound stays possible.
export function QuantityField({ id, value, onChange, min = 1 }) {
  return (
    <div className="flex items-center justify-between">
      <label htmlFor={id} className="text-sm font-semibold text-ink-2">Quantity</label>
      <div className="flex items-center">
        <button type="button" aria-label="One less" disabled={(Number(value) || 0) <= min} onClick={() => onChange(Math.max(min, step(value, -1)))} className="flex h-11 w-11 items-center justify-center disabled:opacity-30">
          <span className={`${DOT} bg-control`}><Minus size={16} strokeWidth={2.4} aria-hidden="true" /></span>
        </button>
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min="0"
          step="any"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="no-spinner h-11 w-14 rounded-sm2 bg-transparent text-center font-bold text-ink focus:bg-surface focus:outline-none focus:ring-2 focus:ring-olive/20"
        />
        <button type="button" aria-label="One more" onClick={() => onChange(step(value, 1))} className="flex h-11 w-11 items-center justify-center">
          <span className={`${DOT} bg-olive text-white`}><Plus size={16} strokeWidth={2.4} aria-hidden="true" /></span>
        </button>
      </div>
    </div>
  )
}
