import { useMemo, useState } from 'react'
import { DndContext, closestCenter } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { restrictToVerticalAxis } from '@dnd-kit/modifiers'
import { useListSensors, DRAG_INSTRUCTIONS } from '../../lib/dndSensors'
import { Search, Plus, PackageOpen, Camera } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { useInventory } from '../../hooks/useInventory'
import { useScanSession } from '../../hooks/useScanSession'
import { useCategoryOrder } from '../../hooks/useCategoryOrder'
import { useDeleteWithUndo } from '../../hooks/useDeleteWithUndo'
import { PageHeader } from '../../components/ui/PageHeader'
import { IconButton } from '../../components/ui/IconButton'
import { EmptyState } from '../../components/ui/EmptyState'
import { ListSkeleton } from '../../components/ui/Skeleton'
import { toast } from '../../components/ui/Toast'
import PhotoScanner from '../../components/PhotoScanner'
import ScanReview from '../../pages/ScanReview'
import { InventoryCategory } from './InventoryCategory'
import { InventoryAddSheet, InventoryEditSheet } from './InventorySheets'
import { useFreshness } from './useFreshness'
import { FreshnessCard } from './FreshnessCard'
import { FreshnessSheet } from './FreshnessSheet'
import { Button } from '../../components/ui/Button'
import { LOCATION_LABELS, locationTheme } from './locationTheme'

// The Kitchen lists only what we have: a row that reaches zero is deleted (with
// Undo), and anything still stored at zero stays out of sight.
const inStock = (item) => (item.qty ?? 0) > 0

function SortableCategory(props) {
  const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({ id: props.category, disabled: props.dragDisabled })
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.6 : undefined, position: 'relative', zIndex: isDragging ? 10 : undefined }
  return (
    <div ref={setNodeRef} style={style}>
      <InventoryCategory {...props} dragHandleProps={props.dragDisabled ? undefined : listeners} />
    </div>
  )
}

export default function KitchenPage({ location }) {
  const theme = locationTheme(location)
  const label = LOCATION_LABELS[location]
  const lower = label.toLowerCase()
  const home = location === 'home_goods'
  const { user, profile } = useAuth()
  const householdId = profile?.household_id
  const userId = user?.id
  const { items, allItems, loading, addItem, updateQty, updateItem, deleteItem, addToGroceryList } = useInventory(householdId, location)
  const fresh = useFreshness({ allItems, updateItem, deleteItem, userId })
  const { scanning, results, error: scanError, uploadAndScan, confirmItems, cancelScan } = useScanSession(householdId)
  const { orderedCategories, reorder } = useCategoryOrder(location)
  const { requestDelete, hiddenIds: removing } = useDeleteWithUndo(deleteItem, { message: (item) => `${item.name} removed from ${label}` })
  const { requestDelete: requestOut, hiddenIds: runningOut } = useDeleteWithUndo(deleteItem, {
    message: (item) => `${item.name} is out, removed from ${label}`,
    secondaryAction: (item) => ({ label: 'Add to list', onClick: () => handleBuy(item) }),
  })
  const hidden = (item) => removing.has(item.id) || runningOut.has(item.id)

  const [search, setSearch] = useState('')
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState(null)
  const [collapsed, setCollapsed] = useState(() => new Set())

  const sensors = useListSensors()

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    return items.filter(i => inStock(i) && !removing.has(i.id) && !runningOut.has(i.id) && (!q || i.name.toLowerCase().includes(q)))
  }, [items, removing, runningOut, search])

  const grouped = useMemo(() => {
    const map = new Map()
    for (const item of visible) {
      const cat = item.category || 'Other'
      if (!map.has(cat)) map.set(cat, [])
      map.get(cat).push(item)
    }
    const known = orderedCategories.filter(c => map.has(c))
    const extra = [...map.keys()].filter(c => !orderedCategories.includes(c)).sort()
    return [...known, ...extra].map(c => [c, map.get(c)])
  }, [visible, orderedCategories])

  const total = items.filter(i => inStock(i) && !hidden(i)).length
  const subtitle = loading && items.length === 0
    ? 'Loading'
    : total === 0
      ? (home ? 'No home goods yet' : `Nothing in the ${lower} yet`)
      : `${label}, ${total} item${total === 1 ? '' : 's'}`

  const handleQty = (item, delta) => {
    const next = (item.qty ?? 0) + delta
    if (next <= 0) requestOut(item)
    else updateQty(item.id, next, userId)
  }
  const handleSave = (id, changes) => {
    const item = changes.qty === 0 && items.find(i => i.id === id)
    if (item) requestOut(item)
    else updateItem(id, changes, userId)
  }
  async function handleBuy(item) {
    const res = await addToGroceryList(item, userId)
    if (!res?.error) toast({ message: `${item.name} added to the grocery list` })
  }
  const handleAdd = async (values) => {
    const res = await addItem({ ...values, userId })
    if (res?.merged) {
      const total = res.item?.qty
      toast({ message: `${values.name} was already in ${home ? '' : 'the '}${lower}${total != null ? `, now ${total}` : ''}` })
    }
  }
  const toggle = (cat) => setCollapsed(prev => {
    const next = new Set(prev)
    if (next.has(cat)) next.delete(cat); else next.add(cat)
    return next
  })

  const dragDisabled = search.trim().length > 0

  return (
    <div className="flex flex-col gap-4 px-5 pt-1.5">
      <PageHeader
        title="Kitchen"
        subtitle={subtitle}
        action={<PhotoScanner label={home ? 'Scan home goods' : `Scan the ${lower}`} icon={Camera} scanning={scanning} onCapture={(file) => uploadAndScan(file, location, userId)} />}
      />

      {fresh.ready && fresh.count > 0 && !fresh.dismissedToday && (
        <FreshnessCard
          count={fresh.count}
          namesLine={fresh.namesLine}
          theme={theme}
          onReview={() => { fresh.dismiss(); fresh.setOpen(true) }}
          onDismiss={fresh.dismiss}
        />
      )}

      <div className="flex items-center gap-2 rounded-tile bg-surface py-1.5 pl-4 pr-1.5 shadow-soft">
        <Search size={20} aria-hidden="true" className="shrink-0 text-ink-3" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={`Search ${lower}`}
          aria-label={`Search ${lower}`}
          enterKeyHint="search"
          autoComplete="off"
          className="h-11 min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-3"
        />
        <IconButton label={home ? 'Add a home item' : `Add a ${lower} item`} variant="fill" size={44} className={`${theme.accentBg} !rounded-bar`} onClick={() => setAdding(true)}>
          <Plus size={22} strokeWidth={2.2} aria-hidden="true" />
        </IconButton>
      </div>

      {scanError && <p role="alert" className="rounded-row bg-danger-tile px-4 py-3 text-sm font-medium text-danger-ink">Scan failed: {scanError}</p>}

      {loading && items.length === 0 ? (
        <ListSkeleton />
      ) : grouped.length === 0 ? (
        <EmptyState icon={PackageOpen} title={search ? 'No matches' : home ? 'No home goods yet' : `The ${lower} is empty`} hint={search ? 'Try a shorter word' : 'Tap + to add something, or scan a shelf'} />
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} modifiers={[restrictToVerticalAxis]} accessibility={{ screenReaderInstructions: DRAG_INSTRUCTIONS }} onDragEnd={({ active, over }) => { if (over && active.id !== over.id) reorder(active.id, over.id) }}>
          <SortableContext items={grouped.map(([c]) => c)} strategy={verticalListSortingStrategy}>
            <div className="flex flex-col gap-4">
              {grouped.map(([category, rows]) => (
                <SortableCategory
                  key={category}
                  category={category}
                  items={rows}
                  theme={theme}
                  collapsed={collapsed.has(category)}
                  onToggle={() => toggle(category)}
                  dragDisabled={dragDisabled}
                  onQty={handleQty}
                  onOpen={setEditing}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {fresh.ready && fresh.count > 0 && fresh.dismissedToday && (
        <Button variant="ghost" size="sm" className="self-center" onClick={() => fresh.setOpen(true)}>Check freshness ({fresh.count})</Button>
      )}

      <FreshnessSheet
        open={fresh.open}
        suspects={fresh.suspects}
        onKeep={fresh.keep}
        onToss={fresh.toss}
        onKeepAll={fresh.keepAll}
        onClose={() => fresh.setOpen(false)}
      />

      <InventoryAddSheet open={adding} location={location} theme={theme} onClose={() => setAdding(false)} onAdd={handleAdd} />
      <InventoryEditSheet item={editing} location={location} theme={theme} onClose={() => setEditing(null)} onSave={handleSave} onDelete={requestDelete} onBuy={handleBuy} />

      {results && (
        <ScanReview
          items={results.items}
          onConfirm={(confirmed, loc) => confirmItems(confirmed, loc, userId)}
          onCancel={cancelScan}
          location={location}
        />
      )}
    </div>
  )
}
