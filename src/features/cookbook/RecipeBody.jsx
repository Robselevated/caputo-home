import { Fragment } from 'react'
import { Card, SectionTitle, Tag } from '../../components/ui/Card'
import { groupBySection, ingredientDetail, splitSteps } from './recipeFormat'

// Ingredients grouped by section. `kitchen` is useRecipeKitchen's check of
// their names: missing ones are tagged Need, or On list once they are on it.
export function IngredientsCard({ ingredients = [], kitchen }) {
  return (
    <Card as="section" className="px-4 pb-1 pt-3.5">
      <SectionTitle className="mb-1.5">Ingredients</SectionTitle>
      {ingredients.length === 0 && <p className="pb-3 text-[15px] text-ink-2">No ingredients listed</p>}
      {groupBySection(ingredients).map((group, gi) => (
        <Fragment key={gi}>
          {group.name && <p className="border-t border-hairline pb-2 pt-3.5 font-bold">{group.name}</p>}
          {group.items.map((ing, i) => {
            const name = String(ing.name ?? '')
            const detail = ingredientDetail(ing)
            return (
              <div key={ing.id ?? `${gi}-${i}`} className="flex min-h-[44px] items-center gap-2.5 border-t border-hairline py-2">
                <p className="min-w-0 flex-1 font-semibold">{ing.name}</p>
                {detail && <p className="max-w-[45%] text-right text-sm text-ink-2">{detail}</p>}
                {kitchen?.onList.has(name) ? <Tag tone="butter">On list</Tag> : kitchen?.missing.has(name) ? <Tag tone="danger">Need</Tag> : null}
              </div>
            )
          })}
        </Fragment>
      ))}
    </Card>
  )
}

// Numbered steps: a real sequence, so an ordered list.
export function Steps({ instructions }) {
  const steps = splitSteps(instructions)
  if (steps.length === 0) return null
  return (
    <section className="px-1 pt-1">
      <SectionTitle>Steps</SectionTitle>
      <ol aria-label="Steps" className="mt-3 flex flex-col gap-3.5 [counter-reset:step]">
        {steps.map((step, i) => (
          <li
            key={i}
            className="relative min-h-7 pl-10 pt-[3px] [counter-increment:step] before:absolute before:left-0 before:top-0 before:flex before:h-7 before:w-7 before:items-center before:justify-center before:rounded-full before:bg-control before:text-sm before:font-bold before:content-[counter(step)]"
          >
            {step}
          </li>
        ))}
      </ol>
    </section>
  )
}
