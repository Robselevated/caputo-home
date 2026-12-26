import { useMemo } from 'react'
import { ChevronRight } from 'lucide-react'
import { Card, Tag } from '../../components/ui/Card'
import { InventoryItemRow } from './InventoryItemRow'

// One category's white card. Items with subcategories group under small
// labels; the heading collapses the card and is the drag activator for
// reordering categories.
export function InventoryCategory({ category, items, showLocation, collapsed, onToggle, dragHandleProps, onQty, onOpen }) {
  const groups = useMemo(() => {
    if (!items.some(i => i.subcategory)) return null
    const map = new Map()
    for (const item of items) {
      const key = item.subcategory || 'Other'
      if (!map.has(key)) map.set(key, [])
      map.get(key).push(item)
    }
    return [...map.entries()]
  }, [items])

  const row = (item) => <InventoryItemRow key={item.id} item={item} showLocation={showLocation} onQty={onQty} onOpen={onOpen} />

  return (
    <Card as="section" className="py-1 pl-4 pr-1.5">
      <h2 className="font-heading text-[19px] font-bold leading-tight tracking-[-0.02em] text-olive-dark">
        <button
          type="button"
          aria-expanded={!collapsed}
          onClick={onToggle}
          className="flex min-h-[52px] w-full items-center gap-2.5 pr-2.5 text-left touch-manipulation"
          {...dragHandleProps}
        >
          <span className="min-w-0 flex-1 truncate">{category}</span>
          <span className="flex font-body tracking-normal" aria-hidden="true"><Tag tone="butter">{items.length}</Tag></span>
          <ChevronRight size={18} aria-hidden="true" className={`shrink-0 transition-transform ${collapsed ? '' : 'rotate-90'}`} />
        </button>
      </h2>
      {!collapsed && (groups
        ? groups.map(([sub, rows]) => (
            <div key={sub}>
              <p className="border-t border-hairline pb-0.5 pt-2.5 text-[13px] font-semibold text-ink-2 [&+div]:border-t-0">{sub}</p>
              {rows.map(row)}
            </div>
          ))
        : items.map(row))}
    </Card>
  )
}
