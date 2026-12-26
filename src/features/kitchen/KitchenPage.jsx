import { useMemo, useState } from 'react'
import { DndContext, closestCenter } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { restrictToVerticalAxis } from '@dnd-kit/modifiers'
import { useListSensors, DRAG_INSTRUCTIONS } from '../../lib/dndSensors'
import { useNavigate } from 'react-router'
import { Search, Plus, Refrigerator, Camera } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { useInventory } from '../../hooks/useInventory'
import { useScanSession } from '../../hooks/useScanSession'
import { useCategoryOrder } from '../../hooks/useCategoryOrder'
import { useDeleteWithUndo } from '../../hooks/useDeleteWithUndo'
import { PageHeader } from '../../components/ui/PageHeader'
import { SegmentedControl } from '../../components/ui/SegmentedControl'
import { SearchBar } from '../../components/ui/Field'
import { IconButton } from '../../components/ui/IconButton'
import { EmptyState } from '../../components/ui/EmptyState'
import { ListSkeleton } from '../../components/ui/Skeleton'
import { toast } from '../../components/ui/Toast'
import PhotoScanner from '../../components/PhotoScanner'
import ScanReview from '../../pages/ScanReview'
import { InventoryCategory } from './InventoryCategory'
import { InventoryAddSheet, InventoryEditSheet, UsedUpSheet } from './InventorySheets'
import { useFreshness } from './useFreshness'
import { FreshnessCard } from './FreshnessCard'
import { FreshnessSheet } from './FreshnessSheet'
import { Button } from '../../components/ui/Button'
import { LOCATIONS, LOCATION_LABELS, inPlace } from './locations'

// The Kitchen lists only what we have: taking the last one asks what to do with
// it, and anything still stored at zero stays out of sight.
const inStock = (item) => (item.qty ?? 0) > 0

// Four across a phone: "Home goods" shortens to fit.
const SEGMENTS = LOCATIONS.map(l => ({ value: l, label: l === 'home_goods' ? 'Home' : LOCATION_LABELS[l] }))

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
  const label = LOCATION_LABELS[location]
  const lower = label.toLowerCase()
  const home = location === 'home_goods'
  const navigate = useNavigate()
  const { user, profile } = useAuth()
  const householdId = profile?.household_id
  const userId = user?.id
  const { items, allItems, loading, addItem, updateQty, updateItem, deleteItem, addToGroceryList } = useInventory(householdId, location)
  const fresh = useFreshness({ allItems, updateItem, deleteItem, userId })
  const { scanning, results, error: scanError, uploadAndScan, confirmItems, cancelScan } = useScanSession(householdId)
  const { orderedCategories, reorder } = useCategoryOrder(location)
  const { requestDelete, hiddenIds: removing } = useDeleteWithUndo(deleteItem, {
    message: (item) => `${item.name} removed from ${LOCATION_LABELS[item.location] ?? label}`,
  })

  const [search, setSearch] = useState('')
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState(null)
  const [usedUp, setUsedUp] = useState(null)
  const [collapsed, setCollapsed] = useState(() => new Set())

  const sensors = useListSensors()

  const query = search.trim().toLowerCase()
  const visible = useMemo(() => {
    const pool = query ? allItems.filter(i => i.name.toLowerCase().includes(query)) : items
    return pool.filter(i => inStock(i) && !removing.has(i.id))
  }, [items, allItems, removing, query])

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

  const count = `${visible.length} item${visible.length === 1 ? '' : 's'}`
  const subtitle = loading && allItems.length === 0
    ? 'Loading'
    : query
      ? `${count} found in the whole kitchen`
      : visible.length === 0
        ? `Nothing in ${inPlace(location)} yet`
        : `${count} in ${inPlace(location)}`

  const handleQty = (item, delta) => {
    const next = (item.qty ?? 0) + delta
    if (next <= 0) setUsedUp(item)
    else updateQty(item.id, next, userId)
  }
  const handleSave = (id, changes) => {
    const item = changes.qty === 0 && allItems.find(i => i.id === id)
    if (item) setUsedUp(item)
    else updateItem(id, changes, userId)
  }
  const handleBuy = (item) => addToGroceryList(item, userId)
  const handleAdd = async (values) => {
    const res = await addItem({ ...values, userId })
    if (res?.merged) {
      const total = res.item?.qty
      toast({ message: `${values.name} was already in ${inPlace(location)}${total != null ? `, now ${total}` : ''}` })
    }
  }
  const toggle = (cat) => setCollapsed(prev => {
    const next = new Set(prev)
    if (next.has(cat)) next.delete(cat); else next.add(cat)
    return next
  })

  return (
    <div className="flex flex-col gap-4 px-5">
      <PageHeader
        title="Kitchen"
        subtitle={subtitle}
        action={<PhotoScanner label={home ? 'Scan home goods' : `Scan the ${lower}`} icon={Camera} scanning={scanning} onCapture={(file) => uploadAndScan(file, location, userId)} />}
      />

      {fresh.ready && fresh.count > 0 && !fresh.dismissedToday && (
        <FreshnessCard
          count={fresh.count}
          namesLine={fresh.namesLine}
          onReview={() => { fresh.dismiss(); fresh.setOpen(true) }}
          onDismiss={fresh.dismiss}
        />
      )}

      <div className="flex items-center gap-2">
        <SearchBar
          label="Search the whole kitchen"
          placeholder="Search the whole kitchen"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          enterKeyHint="search"
          className="min-w-0 flex-1"
        />
        <IconButton label={home ? 'Add a home item' : `Add a ${lower} item`} variant="olive" size={50} onClick={() => setAdding(true)}>
          <Plus size={21} aria-hidden="true" />
        </IconButton>
      </div>

      <SegmentedControl label="Location" options={SEGMENTS} value={location} onChange={(loc) => { setSearch(''); navigate(`/kitchen/${loc}`) }} />

      {scanError && <p role="alert" className="rounded-row bg-danger-tile px-4 py-3 text-sm font-medium text-danger-ink">Scan failed: {scanError}</p>}

      {loading && items.length === 0 ? (
        <ListSkeleton />
      ) : grouped.length === 0 ? (
        query
          ? <EmptyState icon={Search} title="No matches" hint="Try a shorter word, or add it." />
          : <EmptyState icon={Refrigerator} title={home ? 'No home goods yet' : `The ${lower} is empty`} hint="Tap the plus to add something, or scan a shelf." />
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} modifiers={[restrictToVerticalAxis]} accessibility={{ screenReaderInstructions: DRAG_INSTRUCTIONS }} onDragEnd={({ active, over }) => { if (over && active.id !== over.id) reorder(active.id, over.id) }}>
          <SortableContext items={grouped.map(([c]) => c)} strategy={verticalListSortingStrategy}>
            <div className="flex flex-col gap-3.5">
              {grouped.map(([category, rows]) => (
                <SortableCategory
                  key={category}
                  category={category}
                  items={rows}
                  showLocation={!!query}
                  collapsed={!query && collapsed.has(category)}
                  onToggle={() => toggle(category)}
                  dragDisabled={!!query}
                  onQty={handleQty}
                  onOpen={setEditing}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {fresh.ready && fresh.count > 0 && fresh.dismissedToday && (
        <Button variant="ghost" onClick={() => fresh.setOpen(true)}>Check freshness ({fresh.count})</Button>
      )}

      <FreshnessSheet
        open={fresh.open}
        suspects={fresh.suspects}
        onKeep={fresh.keep}
        onToss={fresh.toss}
        onKeepAll={fresh.keepAll}
        onClose={() => fresh.setOpen(false)}
      />

      <InventoryAddSheet open={adding} location={location} onClose={() => setAdding(false)} onAdd={handleAdd} />
      <InventoryEditSheet item={editing} onClose={() => setEditing(null)} onSave={handleSave} onDelete={requestDelete} onBuy={handleBuy} />
      <UsedUpSheet item={usedUp} onClose={() => setUsedUp(null)} onBuy={handleBuy} onRemove={requestDelete} />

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
