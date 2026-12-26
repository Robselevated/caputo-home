import { SectionTitle } from '../../components/ui/Card'
import { RecipePhoto } from '../../components/RecipePhoto'
import { recipeTime } from './recipeFormat'

// The card on screen and the one peeking in load eagerly.
const EAGER_CARDS = 2

// Recipes as a swipe row: wide olive cards that snap one at a time, with the
// next one peeking in from the edge so it reads as swipeable.
export function RecipeShelf({ title, recipes, onOpen }) {
  return (
    <section aria-label={title}>
      <SectionTitle>{title}</SectionTitle>
      <div className="-mx-5 mt-2.5 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 no-scrollbar">
        {recipes.map((recipe, i) => (
          <button
            key={recipe.id}
            type="button"
            onClick={() => onOpen(recipe)}
            className="relative flex h-44 w-[312px] max-w-[88%] shrink-0 snap-start flex-col items-start overflow-hidden rounded-hero bg-olive p-5 text-left text-white active:opacity-95"
          >
            <span aria-hidden="true" className="absolute -bottom-14 -right-[50px] h-[200px] w-[200px] rounded-full bg-butter" />
            <RecipePhoto src={recipe.image_url} size={400} iconSize={40} loading={i < EAGER_CARDS ? 'eager' : 'lazy'} className="absolute -bottom-9 -right-[30px] h-[164px] w-[164px] rounded-full border-[6px] border-surface" />
            <span className="relative line-clamp-4 w-[55%] text-balance font-heading text-[21px] font-extrabold leading-[1.08] tracking-[-0.025em]">{recipe.name}</span>
            {recipeTime(recipe) && <span className="relative mt-1.5 text-[15px] text-olive-pale">{recipeTime(recipe)}</span>}
          </button>
        ))}
      </div>
    </section>
  )
}
