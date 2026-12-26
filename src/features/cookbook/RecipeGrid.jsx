import { RecipeCard } from './RecipeCard'

// Roughly the first screen and a half of cards.
const EAGER_CARDS = 6

export function RecipeGrid({ recipes, coverage, refreshingId, onOpen, onRefresh }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {recipes.map((recipe, i) => (
        <RecipeCard
          key={recipe.id}
          recipe={recipe}
          index={i}
          eager={i < EAGER_CARDS}
          coverage={coverage[recipe.id]}
          refreshing={refreshingId === recipe.id}
          onOpen={onOpen}
          onRefresh={onRefresh}
        />
      ))}
    </div>
  )
}

// First paint with nothing cached: card-shaped placeholders, never a spinner.
export function GridSkeleton({ count = 4 }) {
  return (
    <div className="grid grid-cols-2 gap-3 animate-pulse" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="min-h-[262px] rounded-store bg-hairline p-1.5">
          <div className="h-[138px] rounded-[20px] bg-ground" />
          <div className="mx-2.5 mt-3 h-4 w-3/4 rounded-full bg-track" />
          <div className="mx-2.5 mt-2 h-3 w-1/2 rounded-full bg-track" />
        </div>
      ))}
    </div>
  )
}
