import { ArrowDown, ArrowUp, ChevronRight } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { IconButton } from '../../components/ui/IconButton'
import { visitDate } from './visitDate'

// One restaurant card: its place in line (or, once been, our average score),
// name and food type. The whole card opens the restaurant and, on the list, is
// also the press-and-hold drag activator. `onUp` and `onDown` swap the chevron
// for arrows. `sortable` carries the dnd-kit bindings or is null.
export function RestaurantRow({ restaurant, badge, been = false, onOpen, onUp, onDown, first, last, sortable }) {
  const { name, cuisine, visited_at: visitedAt } = restaurant
  const meta = [cuisine, been && visitedAt ? `Went ${visitDate(visitedAt)}` : null].filter(Boolean).join(', ')
  return (
    <div ref={sortable?.setNodeRef} style={sortable?.style}>
      <Card className="flex min-h-[74px] items-center pr-2">
        <button
          type="button"
          aria-label={`Open ${name}`}
          onClick={() => onOpen(restaurant)}
          {...(sortable?.listeners ?? {})}
          className="flex min-w-0 flex-1 items-center gap-3.5 py-3 pl-3.5 pr-1.5 text-left touch-manipulation"
        >
          <span className={`flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full font-heading text-[17px] font-bold ${been ? 'bg-olive text-white' : 'bg-butter text-ink'}`}>{badge}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{name}</span>
            {meta && <span className="block truncate text-sm text-ink-2">{meta}</span>}
          </span>
          {!onUp && <ChevronRight size={19} aria-hidden="true" className="mr-1.5 shrink-0" />}
        </button>
        {onUp && (
          <>
            <IconButton label={`Move ${name} up`} disabled={first} onClick={onUp}><ArrowUp size={20} aria-hidden="true" /></IconButton>
            <IconButton label={`Move ${name} down`} disabled={last} onClick={onDown}><ArrowDown size={20} aria-hidden="true" /></IconButton>
          </>
        )}
      </Card>
    </div>
  )
}
