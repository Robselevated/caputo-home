import { BookOpen, ShoppingCart, Undo2, Trash2, Plus } from 'lucide-react'
import { Sheet } from '../../components/ui/Sheet'
import { Button } from '../../components/ui/Button'
import { RecipePhoto } from '../../components/RecipePhoto'
import { dayTitle } from '../../lib/week'
import { resolveSection } from '../../lib/mealSections'
import { cookName } from './cooks'

function ChoosePick({ waiting, photoOf, onSchedule, onSomethingElse }) {
  const groups = [...waiting.entries()].filter(([, list]) => list.length > 0)
  return (
    <div className="flex flex-col gap-4 pb-2">
      {groups.length === 0 ? (
        <p className="text-ink-2">No picks waiting. Choose something from the cookbook or add a quick idea.</p>
      ) : (
        groups.map(([section, list]) => (
          <div key={section}>
            <h3 className="mb-1.5 font-body text-sm font-semibold tracking-normal text-ink-2">{section}</h3>
            <ul>
              {list.map(pick => (
                <li key={pick.id} className="border-t border-hairline">
                  <button type="button" aria-label={`Plan ${pick.name}`} onClick={() => onSchedule(pick)} className="flex min-h-[66px] w-full items-center gap-3.5 text-left">
                    <RecipePhoto src={photoOf(pick)} size={160} className="h-[50px] w-[50px] rounded-sm2" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{pick.name}</span>
                      {pick.notes && <span className="block truncate text-sm text-ink-2">{pick.notes}</span>}
                    </span>
                    <Plus size={20} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))
      )}
      <Button variant="secondary" onClick={onSomethingElse}>Something else</Button>
    </div>
  )
}

function ActionRow({ icon: Icon, danger = false, children, ...rest }) {
  return (
    <button type="button" className={`flex min-h-[56px] w-full items-center gap-3.5 border-t border-hairline text-left font-semibold disabled:opacity-40 ${danger ? 'text-danger-ink' : ''}`} {...rest}>
      <Icon size={20} aria-hidden="true" />{children}
    </button>
  )
}

function PlannedMeal({ pick, photo, busy, onOpenRecipe, onShop, onUnschedule, onRemove }) {
  return (
    <div className="flex flex-col gap-4 pb-2">
      <div className="flex items-center gap-3.5">
        <RecipePhoto src={photo} size={200} className="h-[72px] w-[72px] rounded-[20px]" />
        <div className="min-w-0 flex-1">
          <p className="font-heading text-xl font-bold leading-[1.15] tracking-[-0.02em]">{pick.name}</p>
          <p className="mt-[3px] text-sm text-ink-2">{cookName(pick)} is cooking</p>
        </div>
      </div>
      <div>
        {pick.recipe_id && <ActionRow icon={BookOpen} onClick={() => onOpenRecipe(pick)}>Open recipe</ActionRow>}
        {pick.recipe_id && <ActionRow icon={ShoppingCart} disabled={busy} onClick={() => onShop(pick)}>{busy ? 'Checking the kitchen' : 'Shop missing ingredients'}</ActionRow>}
        <ActionRow icon={Undo2} onClick={() => onUnschedule(pick)}>Back to {resolveSection(pick.section)}</ActionRow>
        <ActionRow icon={Trash2} danger onClick={() => onRemove(pick)}>Remove from the plan</ActionRow>
      </div>
    </div>
  )
}

// One night: choose a waiting pick for an open one, or act on the meal
// already there.
export function PlanDaySheet({ night, pick, waiting, photoOf, busy, onClose, onSchedule, onSomethingElse, onOpenRecipe, onShop, onUnschedule, onRemove }) {
  return (
    <Sheet open={!!night} onClose={onClose} title={night ? dayTitle(night.date) : ''}>
      {night && (pick ? (
        <PlannedMeal pick={pick} photo={photoOf(pick)} busy={busy} onOpenRecipe={onOpenRecipe} onShop={onShop} onUnschedule={onUnschedule} onRemove={onRemove} />
      ) : (
        <ChoosePick waiting={waiting} photoOf={photoOf} onSchedule={onSchedule} onSomethingElse={onSomethingElse} />
      ))}
    </Sheet>
  )
}
