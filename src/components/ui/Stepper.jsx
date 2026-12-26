import { Minus, Plus } from 'lucide-react'

const DOT = 'flex h-8 w-8 items-center justify-center rounded-full'

// Quantity stepper: sand minus, bold count, olive plus. The circles are 32px
// inside 44px targets.
export function Stepper({ value, name, onMinus, onPlus, minusDisabled = false, onValueTap }) {
  return (
    <div className="flex shrink-0 items-center">
      <button type="button" aria-label={`Fewer ${name}`} disabled={minusDisabled} onClick={onMinus} className="flex h-11 w-11 items-center justify-center disabled:opacity-30">
        <span className={`${DOT} bg-control text-ink`}><Minus size={16} strokeWidth={2.4} aria-hidden="true" /></span>
      </button>
      {onValueTap ? (
        <button type="button" onClick={onValueTap} aria-label={`Set quantity of ${name}`} className="h-11 min-w-[24px] text-center font-bold text-ink">
          {value}
        </button>
      ) : (
        <span className="min-w-[24px] text-center font-bold text-ink">{value}</span>
      )}
      <button type="button" aria-label={`More ${name}`} onClick={onPlus} className="flex h-11 w-11 items-center justify-center">
        <span className={`${DOT} bg-olive text-white`}><Plus size={16} strokeWidth={2.4} aria-hidden="true" /></span>
      </button>
    </div>
  )
}
