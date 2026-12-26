import { useState } from 'react'
import { DndContext, closestCenter } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy, arrayMove, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { restrictToVerticalAxis } from '@dnd-kit/modifiers'
import { useListSensors, DRAG_INSTRUCTIONS } from '../../lib/dndSensors'
import { GroceryItemRow } from './GroceryItemRow'
import { storeTheme, storeLabel } from './storeTheme'

function SortableRow({ item, ...rest }) {
  const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({ id: item.id, disabled: !!item.checked })
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : undefined,
    zIndex: isDragging ? 10 : undefined,
    position: 'relative',
  }
  return <GroceryItemRow item={item} sortable={item.checked ? null : { setNodeRef, listeners, style }} {...rest} />
}

// One store's tinted tile with its rows; unchecked rows reorder by press-and-hold.
export function GroceryStoreGroup({ store, items, onCheck, onQty, onOpen, onReorder }) {
  const theme = storeTheme(store)
  const sensors = useListSensors()
  const [stepping, setStepping] = useState(null)
  const unchecked = items.filter(i => !i.checked)

  const handleDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return
    const from = unchecked.findIndex(i => i.id === active.id)
    const to = unchecked.findIndex(i => i.id === over.id)
    if (from === -1 || to === -1) return
    onReorder(arrayMove(unchecked, from, to).map(i => i.id))
  }

  return (
    <section className={`rounded-store p-1.5 ${theme.tile} ${theme.ink}`}>
      <div className="flex items-center justify-between gap-3 px-3 pb-[11px] pt-2.5">
        <h2 className="min-w-0 truncate font-heading text-[19px] font-bold leading-tight tracking-[-0.02em]">{storeLabel(store)}</h2>
        <span className="shrink-0 text-sm font-semibold">{unchecked.length ? `${unchecked.length} left` : 'All done'}</span>
      </div>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd} modifiers={[restrictToVerticalAxis]} accessibility={{ screenReaderInstructions: DRAG_INSTRUCTIONS }}>
        <SortableContext items={unchecked.map(i => i.id)} strategy={verticalListSortingStrategy}>
          <div className="rounded-[21px] bg-surface px-1">
            {items.map(item => (
              <SortableRow key={item.id} item={item} stepping={stepping === item.id} onStep={setStepping} onCheck={onCheck} onQty={onQty} onOpen={onOpen} />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </section>
  )
}
