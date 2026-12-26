import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { Plus } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { useMealPicks } from '../../hooks/useMealPicks'
import { useRecipes } from '../../hooks/useRecipes'
import { useRecipeKitchen } from '../../hooks/useRecipeKitchen'
import { useRecipeMatch } from '../../hooks/useRecipeMatch'
import { useDeleteWithUndo } from '../../hooks/useDeleteWithUndo'
import { PageHeader } from '../../components/ui/PageHeader'
import { IconButton } from '../../components/ui/IconButton'
import { SectionTitle } from '../../components/ui/Card'
import { ListSkeleton } from '../../components/ui/Skeleton'
import { toast } from '../../components/ui/Toast'
import { DEFAULT_SECTIONS, resolveSection } from '../../lib/mealSections'
import { dayTitle, inSentence, weekNights, weekTitle } from '../../lib/week'
import { coverageLabel, plural, recipeTime } from '../cookbook/recipeFormat'
import { PickCard } from './PickCard'
import { AddPickSheet } from './AddPickSheet'
import { WeekPlan } from './WeekPlan'
import { PlanDaySheet } from './PlanDaySheet'
import { PickNightSheet } from './PickNightSheet'

// One person's waiting picks.
function PicksSection({ section, count, onAdd, onClear, children }) {
  return (
    <section aria-label={section} className="mt-2">
      <div className="flex min-h-[44px] items-center justify-between">
        <SectionTitle>{section}</SectionTitle>
        {count > 0 && <button type="button" aria-label={`Clear ${section}`} onClick={onClear} className="h-11 px-1 text-sm font-semibold text-ink-2">Clear</button>}
      </div>
      <div className="flex flex-col gap-2.5">
        {children}
        <button
          type="button"
          aria-label={`Add a pick to ${section}`}
          onClick={onAdd}
          className="flex min-h-[52px] items-center gap-2.5 rounded-[20px] border-[1.5px] border-dashed border-field-dashed px-4 text-[15px] font-semibold text-olive"
        >
          <Plus size={20} aria-hidden="true" />Add a pick
        </button>
      </div>
    </section>
  )
}

export default function PlanningPage() {
  const navigate = useNavigate()
  const { user, profile } = useAuth()
  const householdId = profile?.household_id
  const userId = user?.id
  const { picks, loading, addPick, schedulePick, planNight, removePick, clearSection } = useMealPicks(householdId)
  const { recipes } = useRecipes(householdId)
  const { ingredientsOf, check, ready } = useRecipeKitchen(householdId)
  const { matchIngredients, addMissingToGroceryList } = useRecipeMatch(householdId)
  const { requestDelete, hiddenIds } = useDeleteWithUndo(removePick, { message: (pick) => `${pick.name} removed from the plan` })
  // A whole section goes through the same undo window; the "item" is the section name.
  const { requestDelete: requestClear, hiddenIds: clearing } = useDeleteWithUndo(clearSection, { message: (s) => `${s.name} cleared` })

  const [addingTo, setAddingTo] = useState(null)
  const [busyId, setBusyId] = useState(null)
  // Which seven nights are showing (0 starts today) and which one is big.
  const [week, setWeek] = useState(0)
  const [nightIndex, setNightIndex] = useState(0)
  // The night whose sheet is open, the night "Something else" adds to, and the
  // waiting pick being given a night.
  const [openNight, setOpenNight] = useState(null)
  const [addingForNight, setAddingForNight] = useState(null)
  const [placing, setPlacing] = useState(null)

  // Picks without a day wait in the lists; picks with one sit on the calendar.
  const { bySection, planned } = useMemo(() => {
    const bySection = new Map(DEFAULT_SECTIONS.map(s => [s, []]))
    const planned = new Map()
    for (const pick of picks) {
      if (hiddenIds.has(pick.id)) continue
      if (pick.planned_for) {
        planned.set(pick.planned_for, pick)
        continue
      }
      const section = resolveSection(pick.section)
      if (clearing.has(section)) continue
      bySection.get(section).push(pick)
    }
    return { bySection, planned }
  }, [picks, hiddenIds, clearing])

  const nights = weekNights(week)
  const plannedCount = nights.filter(n => planned.has(n.key)).length
  const booting = loading && picks.length === 0

  const recipeById = useMemo(() => new Map(recipes.map(r => [r.id, r])), [recipes])
  // The recipe's photo as it is now; the pick only holds the one it was added with.
  const photoOf = (pick) => recipeById.get(pick.recipe_id)?.image_url || pick.image_url
  const kitchenOf = (pick) => {
    const names = pick.recipe_id ? ingredientsOf(pick.recipe_id) : []
    return ready && names.length ? check(names) : null
  }
  const timeOf = (pick) => recipeTime(recipeById.get(pick.recipe_id))
  const mealOn = (key) => {
    const pick = planned.get(key)
    return pick ? { pick, photo: photoOf(pick), time: timeOf(pick), kitchen: kitchenOf(pick) } : null
  }

  const handleAdd = (values) => (values.plannedFor
    ? planNight(values.plannedFor, { section: values.section, values: { ...values, userId } })
    : addPick({ userId, ...values }))
  const openPick = openNight ? planned.get(openNight.key) : null
  const closeNight = () => setOpenNight(null)
  const handleSchedule = (pick) => { planNight(openNight.key, { pickId: pick.id }); closeNight() }
  const handleUnschedule = (pick) => { schedulePick(pick.id, null); closeNight() }
  const handleRemovePlanned = (pick) => { requestDelete(pick); closeNight() }
  const handleSomethingElse = () => { setAddingForNight(openNight); closeNight() }
  const handlePlace = async (night, section) => {
    const res = await planNight(night.key, { pickId: placing.id, section })
    if (!res.error) toast({ message: `${placing.name} planned for ${inSentence(night.label)}` })
    return res
  }
  const handleOpen = (pick) => navigate(`/cookbook/${pick.recipe_id}`)
  const handleShop = async (pick) => {
    setBusyId(pick.id)
    try {
      const { data, error } = await matchIngredients(pick.recipe_id)
      if (error || !data) {
        toast({ message: `Couldn't check the kitchen for ${pick.name}`, tone: 'error' })
        return
      }
      if (data.missing.length === 0) {
        toast({ message: `You have everything for ${pick.name}` })
        return
      }
      // Leave out what is on the list already, so a second tap never doubles it.
      const { onList } = check(data.missing.map(i => String(i.name ?? '')))
      const missing = data.missing.filter(i => !onList.has(String(i.name ?? '')))
      if (missing.length === 0) {
        toast({ message: `Everything for ${pick.name} is on the list` })
        return
      }
      const res = await addMissingToGroceryList(missing, pick.name, userId, householdId)
      if (res?.error) toast({ message: `Couldn't add the missing ingredients for ${pick.name}`, tone: 'error' })
      else toast({ message: `Added ${plural(missing.length, 'item')} to the grocery list` })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="flex flex-col gap-4 px-5">
      <PageHeader
        title={weekTitle(week, nights)}
        subtitle={booting ? 'Loading your plan' : `${plannedCount} of 7 nights planned`}
        action={
          <IconButton label="Add a pick" variant="control" size={46} onClick={() => setAddingTo(DEFAULT_SECTIONS[0])}>
            <Plus size={21} aria-hidden="true" />
          </IconButton>
        }
      />

      {booting ? (
        <ListSkeleton />
      ) : (
        <>
          <WeekPlan
            nights={nights}
            selected={nights[nightIndex]}
            planned={planned}
            mealOn={mealOn}
            busyId={busyId}
            onStep={(by) => { setWeek(w => w + by); setNightIndex(0) }}
            onSelect={(night) => setNightIndex(nights.indexOf(night))}
            onOpenDay={(night) => { setNightIndex(nights.indexOf(night)); setOpenNight(night) }}
            onOpenRecipe={handleOpen}
            onShop={handleShop}
          />
          {DEFAULT_SECTIONS.map(section => {
            const waiting = bySection.get(section)
            return (
              <PicksSection key={section} section={section} count={waiting.length} onAdd={() => setAddingTo(section)} onClear={() => requestClear({ id: section, name: section })}>
                {waiting.map(pick => (
                  <PickCard
                    key={pick.id}
                    pick={pick}
                    photo={photoOf(pick)}
                    detail={[timeOf(pick), coverageLabel(kitchenOf(pick))].filter(Boolean).join(', ')}
                    onOpen={handleOpen}
                    onPlan={setPlacing}
                    onRemove={requestDelete}
                  />
                ))}
              </PicksSection>
            )
          })}
        </>
      )}

      <AddPickSheet
        open={!!addingTo}
        section={addingTo ?? DEFAULT_SECTIONS[0]}
        sections={DEFAULT_SECTIONS}
        recipes={recipes}
        onClose={() => setAddingTo(null)}
        onAdd={handleAdd}
      />

      <PlanDaySheet
        night={openNight}
        pick={openPick}
        waiting={bySection}
        photoOf={photoOf}
        busy={!!openPick && busyId === openPick.id}
        onClose={closeNight}
        onSchedule={handleSchedule}
        onSomethingElse={handleSomethingElse}
        onOpenRecipe={handleOpen}
        onShop={handleShop}
        onUnschedule={handleUnschedule}
        onRemove={handleRemovePlanned}
      />

      <AddPickSheet
        open={!!addingForNight}
        title={addingForNight ? `Plan ${dayTitle(addingForNight.date)}` : 'Add a pick'}
        section={DEFAULT_SECTIONS[0]}
        sections={DEFAULT_SECTIONS}
        recipes={recipes}
        plannedFor={addingForNight?.key}
        onClose={() => setAddingForNight(null)}
        onAdd={handleAdd}
      />

      <PickNightSheet
        open={!!placing}
        section={placing ? resolveSection(placing.section) : undefined}
        planned={planned}
        onPick={handlePlace}
        onClose={() => setPlacing(null)}
      />
    </div>
  )
}
