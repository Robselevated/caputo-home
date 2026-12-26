import { Stepper } from '../../components/ui/Stepper'
import { LOCATION_LABELS } from './locations'

export function rowDetail(item, showLocation = false) {
  return [showLocation && LOCATION_LABELS[item.location], item.unit, item.notes].filter(Boolean).join(', ')
}

// One row inside a category card. Only stocked items get here. The name and the
// count open the edit sheet; `showLocation` is for search results, which come
// from the whole kitchen.
export function InventoryItemRow({ item, showLocation, onQty, onOpen }) {
  const detail = rowDetail(item, showLocation)
  return (
    <div className="flex min-h-[60px] items-center gap-2 border-t border-hairline">
      <button type="button" aria-label={`Edit ${item.name}`} onClick={() => onOpen(item)} className="flex min-h-[46px] min-w-0 flex-1 flex-col items-start justify-center text-left">
        <span className="w-full truncate font-semibold text-ink">{item.name}</span>
        {detail && <span className="w-full truncate text-sm text-ink-2">{detail}</span>}
      </button>
      <Stepper value={item.qty} name={item.name} onMinus={() => onQty(item, -1)} onPlus={() => onQty(item, 1)} onValueTap={() => onOpen(item)} />
    </div>
  )
}
