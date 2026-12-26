import { X } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { IconButton } from '../../components/ui/IconButton'
import { Button } from '../../components/ui/Button'
import { RecipePhoto } from '../../components/RecipePhoto'

// One waiting pick: tap the name for the recipe, Plan to give it a night.
// `detail` is the recipe's time and kitchen status when there is one.
export function PickCard({ pick, photo, detail, onOpen, onPlan, onRemove }) {
  const meta = detail || pick.notes || (pick.recipe_id ? '' : 'Quick idea')
  const text = (
    <>
      <span className="font-semibold leading-[1.2] text-ink">{pick.name}</span>
      {meta && <span className="w-full truncate text-sm text-ink-2">{meta}</span>}
    </>
  )
  const textClass = 'flex min-h-[44px] min-w-0 flex-1 flex-col items-start justify-center text-left'

  return (
    <Card className="flex items-center gap-3 py-[9px] pl-[9px] pr-1">
      <RecipePhoto src={photo} size={160} className="h-[52px] w-[52px] rounded-sm2" />
      {pick.recipe_id
        ? <button type="button" aria-label={`Open ${pick.name}`} onClick={() => onOpen(pick)} className={textClass}>{text}</button>
        : <div className={textClass}>{text}</div>}
      <div className="flex shrink-0 items-center">
        <Button size="sm" variant="secondary" aria-label={`Pick a night for ${pick.name}`} onClick={() => onPlan(pick)}>Plan</Button>
        <IconButton label={`Remove ${pick.name}`} onClick={() => onRemove(pick)}><X size={17} aria-hidden="true" /></IconButton>
      </div>
    </Card>
  )
}
