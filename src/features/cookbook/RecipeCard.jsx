import { RefreshCw } from 'lucide-react'
import { IconButton } from '../../components/ui/IconButton'
import { RecipePhoto } from '../../components/RecipePhoto'
import { coverageLabel, recipeTime } from './recipeFormat'

// Card colors take turns down the grid.
const TONES = ['bg-control text-ink', 'bg-olive-soft text-white', 'bg-butter text-ink', 'bg-blush text-ink', 'bg-sage text-ink']

// One grid card: photo with the ingredient status on it, name and time. A
// linked recipe without a photo gets a refresh control to fetch one. The first
// rows load eagerly so coming back to the tab paints them at once.
export function RecipeCard({ recipe, index = 0, coverage, refreshing, eager = false, onOpen, onRefresh }) {
  const status = coverageLabel(coverage)
  const time = recipeTime(recipe)
  const canRefresh = !!recipe.source_url && !recipe.image_url

  return (
    <div className="relative">
      <button type="button" onClick={() => onOpen(recipe)} className={`flex h-full min-h-[262px] w-full flex-col rounded-store p-1.5 text-left active:opacity-90 ${TONES[index % TONES.length]}`}>
        <span className="relative block w-full">
          <RecipePhoto src={recipe.image_url} size={480} iconSize={34} loading={eager ? 'eager' : 'lazy'} className="h-[138px] w-full rounded-[20px]" />
          {status && <span className="absolute bottom-2 left-2 rounded-full bg-surface px-2.5 py-1 text-[13px] font-semibold text-ink">{status}</span>}
        </span>
        <span className="block px-2.5 pb-2.5 pt-3">
          <span className="line-clamp-3 font-heading text-[17px] font-bold leading-[1.15] tracking-[-0.02em]">{recipe.name}</span>
          {time && <span className="mt-1.5 block text-sm">{time}</span>}
        </span>
      </button>
      {canRefresh && (
        <IconButton label={`Fetch a photo for ${recipe.name}`} variant="surface" className="absolute right-3 top-3" disabled={refreshing} onClick={() => onRefresh(recipe)}>
          <RefreshCw size={18} aria-hidden="true" className={refreshing ? 'animate-spin' : ''} />
        </IconButton>
      )}
    </div>
  )
}
