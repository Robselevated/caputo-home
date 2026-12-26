import { CheckCircle } from '../../components/ui/CheckCircle'
import { Stepper } from '../../components/ui/Stepper'

export const amountOf = (item) => (item.unit ? `${item.qty ?? 1} ${item.unit}` : String(item.qty ?? 1))

// One row inside a store tile. The name is the drag activator (press and hold)
// and a tap on it opens the edit sheet; `sortable` carries the dnd-kit bindings
// or is null when the row cannot move. The amount turns into a stepper when
// tapped (`stepping`).
export function GroceryItemRow({ item, stepping, onStep, onCheck, onQty, onOpen, sortable }) {
  const checked = !!item.checked
  return (
    <div
      ref={sortable?.setNodeRef}
      style={sortable?.style}
      className="flex min-h-[58px] items-center border-b border-hairline bg-surface first:rounded-t-[21px] last:rounded-b-[21px] last:border-b-0"
    >
      <CheckCircle
        checked={checked}
        label={checked ? `Undo check off ${item.name}` : `Check off ${item.name}`}
        onClick={() => onCheck(item)}
      />
      <button
        type="button"
        aria-label={`Edit ${item.name}`}
        onClick={() => onOpen(item)}
        {...(sortable?.listeners ?? {})}
        className={`flex min-h-[46px] min-w-0 flex-1 flex-col items-start justify-center text-left touch-manipulation ${checked ? 'opacity-50' : ''}`}
      >
        <span className={`w-full truncate font-semibold text-ink ${checked ? 'line-through' : ''}`}>{item.name}</span>
        {item.notes && <span className="w-full truncate text-sm text-ink-2">{item.notes}</span>}
      </button>
      {checked ? null : stepping ? (
        <Stepper
          value={item.qty ?? 1}
          name={item.name}
          minusDisabled={(item.qty ?? 1) <= 1}
          onMinus={() => onQty(item, -1)}
          onPlus={() => onQty(item, 1)}
          onValueTap={() => onStep(null)}
        />
      ) : (
        <button type="button" aria-label={`Change amount of ${item.name}, ${amountOf(item)}`} onClick={() => onStep(item.id)} className="h-11 min-w-[44px] shrink-0 px-2.5 text-right text-sm text-ink-2">
          {amountOf(item)}
        </button>
      )}
    </div>
  )
}
