import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { Plus, Heart, UtensilsCrossed } from 'lucide-react'
import { DndContext, closestCenter } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy, arrayMove, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { restrictToVerticalAxis } from '@dnd-kit/modifiers'
import { useAuth } from '../../hooks/useAuth'
import { useRestaurants, averageScore } from '../../hooks/useRestaurants'
import { useListSensors, DRAG_INSTRUCTIONS } from '../../lib/dndSensors'
import { PageHeader } from '../../components/ui/PageHeader'
import { IconButton } from '../../components/ui/IconButton'
import { SegmentedControl } from '../../components/ui/SegmentedControl'
import { SectionTitle } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { ListSkeleton } from '../../components/ui/Skeleton'
import { RestaurantRow } from './RestaurantRow'
import { RestaurantSearchSheet } from './RestaurantSearchSheet'
import { RestaurantMap } from './RestaurantMap'
import { useBackfillLocations } from './useBackfillLocations'

const VIEWS = [
  { value: 'list', label: 'Up next' },
  { value: 'archived', label: 'Been there' },
]

// Pin colors: olive for places to try, sand for places we've been.
const PIN = { list: '#5A5D40', archived: '#A08F6B' }

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
const newestVisit = (a, b) => String(b.visited_at ?? '').localeCompare(String(a.visited_at ?? ''))

// A place on the list. Press and hold still drags it; Reorder shows arrows.
function SortableRow({ restaurant, ...rest }) {
  const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({ id: restaurant.id })
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : undefined,
    zIndex: isDragging ? 10 : undefined,
    position: 'relative',
  }
  return <RestaurantRow restaurant={restaurant} sortable={{ setNodeRef, listeners, style }} {...rest} />
}

export default function DateNightPage() {
  const navigate = useNavigate()
  const { user, profile } = useAuth()
  const householdId = profile?.household_id
  const { restaurants, ratings, loading, addRestaurant, reorder, setLocation } = useRestaurants(householdId)
  const sensors = useListSensors()
  const [view, setView] = useState('list')
  const [searching, setSearching] = useState(false)
  const [reordering, setReordering] = useState(false)

  const upNext = useMemo(() => restaurants.filter(r => r.status === 'list'), [restaurants])
  const beenThere = useMemo(() => restaurants.filter(r => r.status === 'archived').sort(newestVisit), [restaurants])
  const averages = useMemo(() => {
    const byPlace = new Map()
    for (const r of ratings) byPlace.set(r.restaurant_id, [...(byPlace.get(r.restaurant_id) ?? []), r])
    return new Map([...byPlace].map(([id, rows]) => [id, averageScore(rows)]))
  }, [ratings])

  useBackfillLocations(restaurants, setLocation)
  const shown = view === 'list' ? upNext : beenThere
  const hasPins = shown.some(r => r.lat != null && r.lng != null)

  const handleDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return
    const from = upNext.findIndex(r => r.id === active.id)
    const to = upNext.findIndex(r => r.id === over.id)
    if (from === -1 || to === -1) return
    move(from, to)
  }

  const move = (from, to) => reorder(arrayMove(upNext, from, to).map(r => r.id))

  const open = (r) => navigate(`/date-night/${r.id}`)
  const subtitle = loading && restaurants.length === 0
    ? 'Loading your list'
    : `${plural(upNext.length, 'place')} to try, ${beenThere.length} been`

  return (
    <div className="flex flex-col gap-4 px-5">
      <PageHeader
        title="Date Night"
        subtitle={subtitle}
        action={
          <IconButton label="Add a restaurant" variant="control" size={46} onClick={() => setSearching(true)}>
            <Plus size={21} aria-hidden="true" />
          </IconButton>
        }
      />

      <SegmentedControl label="Date Night lists" options={VIEWS} value={view} onChange={setView} />

      {hasPins && <RestaurantMap restaurants={shown} color={PIN[view]} onOpen={open} />}

      {loading && restaurants.length === 0 ? (
        <ListSkeleton />
      ) : view === 'list' ? (
        upNext.length === 0 ? (
          <EmptyState
            icon={UtensilsCrossed}
            title="Nothing on the list yet"
            hint="Search for a place you want to try."
            action={<Button variant="secondary" onClick={() => setSearching(true)}><Plus size={19} aria-hidden="true" />Add a restaurant</Button>}
          />
        ) : (
          <section aria-label="Up next">
            <div className="mb-1 flex min-h-[44px] items-center justify-between">
              <SectionTitle>Up next</SectionTitle>
              {upNext.length > 1 && (
                <button type="button" onClick={() => setReordering(v => !v)} className="min-h-[44px] px-1 text-sm font-semibold text-olive">
                  {reordering ? 'Done' : 'Reorder'}
                </button>
              )}
            </div>
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd} modifiers={[restrictToVerticalAxis]} accessibility={{ screenReaderInstructions: DRAG_INSTRUCTIONS }}>
              <SortableContext items={upNext.map(r => r.id)} strategy={verticalListSortingStrategy}>
                <div className="flex flex-col gap-2.5">
                  {upNext.map((r, i) => (
                    <SortableRow
                      key={r.id}
                      restaurant={r}
                      badge={i + 1}
                      onOpen={open}
                      onUp={reordering ? () => move(i, i - 1) : undefined}
                      onDown={reordering ? () => move(i, i + 1) : undefined}
                      first={i === 0}
                      last={i === upNext.length - 1}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          </section>
        )
      ) : beenThere.length === 0 ? (
        <EmptyState icon={Heart} title="No dates logged yet" hint="Open a place and tap We went after you go." />
      ) : (
        <section aria-label="Been there">
          <SectionTitle className="mb-2.5">Been there</SectionTitle>
          <div className="flex flex-col gap-2.5">
            {beenThere.map(r => (
              <RestaurantRow key={r.id} restaurant={r} been badge={averages.get(r.id)?.toFixed(1) ?? '-'} onOpen={open} />
            ))}
          </div>
        </section>
      )}

      <RestaurantSearchSheet open={searching} onClose={() => setSearching(false)} onAdd={(place) => addRestaurant(place, user?.id)} />
    </div>
  )
}
