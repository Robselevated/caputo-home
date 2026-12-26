import { ChevronLeft, ChevronRight, Ellipsis, Plus } from 'lucide-react'
import { IconButton } from '../../components/ui/IconButton'
import { Button } from '../../components/ui/Button'
import { Card, SectionTitle, StatRow } from '../../components/ui/Card'
import { RecipePhoto } from '../../components/RecipePhoto'
import { dayTitle, shortDate, weekRange } from '../../lib/week'
import { cookName } from './cooks'

const dayText = (night) => `${night.name} ${shortDate(night.date)}`

function DayStrip({ nights, planned, selected, onSelect }) {
  return (
    <div role="group" aria-label="Nights" className="grid grid-cols-7 gap-1.5">
      {nights.map(night => {
        const on = night.key === selected.key
        return (
          <button
            key={night.key}
            type="button"
            aria-pressed={on}
            aria-label={`Show ${dayTitle(night.date)}${planned.has(night.key) ? ', planned' : ''}`}
            onClick={() => onSelect(night)}
            className={`flex flex-col items-center gap-px rounded-[15px] pb-2 pt-[9px] transition-colors ${on ? 'bg-olive text-white' : 'bg-surface text-ink'}`}
          >
            <span className={`text-[13px] ${on ? 'text-olive-pale' : 'text-ink-2'}`}>{night.name}</span>
            <span className="font-heading text-[19px] font-bold leading-[1.2] tracking-[-0.02em]">{night.num}</span>
            <span className={`mt-[3px] h-[5px] w-[5px] rounded-full bg-current ${planned.has(night.key) ? '' : 'opacity-0'}`} />
          </button>
        )
      })}
    </div>
  )
}

// The chosen night, big. `meal` is null for an open night.
function NightCard({ night, meal, busy, onOpenDay, onOpenRecipe, onShop }) {
  const title = <p className="text-[15px] text-olive-pale">{night.label}</p>
  const name = (text) => <h2 className="mt-1.5 text-balance font-heading text-[25px] font-extrabold leading-[1.08] tracking-[-0.025em]">{text}</h2>

  if (!meal) {
    return (
      <div className="relative overflow-hidden rounded-hero bg-olive p-5 text-white">
        <div aria-hidden="true" className="absolute -right-[46px] -top-[50px] h-[210px] w-[210px] rounded-full bg-butter" />
        <div aria-hidden="true" className="absolute -right-7 -top-[30px] h-[172px] w-[172px] rounded-full border-[24px] border-surface bg-[#f1ebdd]" />
        <div className="relative min-h-[150px] w-[176px]">{title}{name('Nothing planned yet')}</div>
        <Button variant="butter" className="relative w-full" onClick={() => onOpenDay(night)}>Pick a meal</Button>
      </div>
    )
  }

  const { pick, photo, time, kitchen } = meal
  const allSet = kitchen && kitchen.missing.size === 0
  return (
    <div className="relative overflow-hidden rounded-hero bg-olive p-5 text-white">
      <div aria-hidden="true" className="absolute -right-[46px] -top-[50px] h-[210px] w-[210px] rounded-full bg-butter" />
      <RecipePhoto src={photo} size={400} iconSize={44} className="absolute -right-[30px] -top-[30px] h-[184px] w-[184px] rounded-full border-[6px] border-surface" />
      <div className="relative min-h-[150px] w-[55%]">
        {title}
        {name(pick.name)}
        <p className="mt-2 text-[15px] text-olive-pale">{cookName(pick)} is cooking</p>
      </div>
      {pick.recipe_id ? (
        <>
          {(time || kitchen) && (
            <StatRow
              className="relative mt-4"
              stats={[
                time && { value: time, label: 'to make' },
                kitchen && { value: `${kitchen.matched} of ${kitchen.total}`, label: 'in the kitchen' },
                kitchen && { value: kitchen.toBuy, label: 'to buy' },
              ].filter(Boolean)}
            />
          )}
          <div className="relative mt-[18px] flex gap-2">
            <Button variant="butter" className="flex-1 !px-2" onClick={() => onOpenRecipe(pick)}>See recipe</Button>
            {kitchen && (
              <Button variant="dark" className="flex-1 !px-2" disabled={busy || kitchen.toBuy === 0} onClick={() => onShop(pick)}>
                {busy ? 'Checking' : allSet ? 'You have it all' : kitchen.toBuy === 0 ? 'On the list' : `Add ${kitchen.toBuy} to list`}
              </Button>
            )}
            <IconButton label="More for this night" variant="dark" size={50} onClick={() => onOpenDay(night)}><Ellipsis size={21} aria-hidden="true" /></IconButton>
          </div>
        </>
      ) : (
        <Button variant="butter" className="relative mt-4 w-full" onClick={() => onOpenDay(night)}>Change this night</Button>
      )}
    </div>
  )
}

function NightRow({ night, meal, onOpen }) {
  return (
    <button
      type="button"
      aria-label={meal ? `${dayText(night)}: ${meal.pick.name}, ${cookName(meal.pick)} cooking` : `Plan a meal for ${dayText(night)}`}
      onClick={() => onOpen(night)}
      className="flex min-h-[60px] w-full items-center gap-3.5 border-t border-hairline text-left"
    >
      <span className="w-9 shrink-0 text-center">
        <span className="block text-[13px] text-ink-2">{night.name}</span>
        <span className="block font-heading text-lg font-bold leading-[1.1]">{night.num}</span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{meal ? meal.pick.name : 'Nothing planned'}</span>
        <span className="block truncate text-sm text-ink-2">
          {meal ? [`${cookName(meal.pick)} is cooking`, meal.time].filter(Boolean).join(', ') : 'Tap to plan a meal'}
        </span>
      </span>
      {meal ? <ChevronRight size={19} aria-hidden="true" /> : <Plus size={20} aria-hidden="true" />}
    </button>
  )
}

// Seven nights: arrows, a day strip, the chosen night as a big card, and all
// seven as a list. `mealOn(key)` gives a night's meal with its recipe details.
export function WeekPlan({ nights, selected, planned, mealOn, busyId, onStep, onSelect, onOpenDay, onOpenRecipe, onShop }) {
  const meal = mealOn(selected.key)
  return (
    <section aria-label="Week plan" className="-mt-2">
      <div className="-mx-2 mb-1.5 flex items-center justify-between">
        <IconButton label="Previous week" className="!text-olive" onClick={() => onStep(-1)}><ChevronLeft size={21} aria-hidden="true" /></IconButton>
        <p className="text-[15px] font-semibold">{weekRange(nights)}</p>
        <IconButton label="Next week" className="!text-olive" onClick={() => onStep(1)}><ChevronRight size={21} aria-hidden="true" /></IconButton>
      </div>
      <DayStrip nights={nights} planned={planned} selected={selected} onSelect={onSelect} />
      <div className="mt-4">
        <NightCard night={selected} meal={meal} busy={!!meal && busyId === meal.pick.id} onOpenDay={onOpenDay} onOpenRecipe={onOpenRecipe} onShop={onShop} />
      </div>
      <Card className="mt-4 pb-1 pl-4 pr-3.5 pt-3.5">
        <SectionTitle className="mb-1.5">All seven nights</SectionTitle>
        {nights.map(night => <NightRow key={night.key} night={night} meal={mealOn(night.key)} onOpen={onOpenDay} />)}
      </Card>
    </section>
  )
}
