import { useState } from 'react'
import { useParams, useNavigate } from 'react-router'
import { BookOpen, CalendarPlus, CookingPot, Ellipsis, ExternalLink } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { useRecipes, useRecipe } from '../../hooks/useRecipes'
import { useRecipeKitchen } from '../../hooks/useRecipeKitchen'
import { useRecipeMatch } from '../../hooks/useRecipeMatch'
import { useMealPicks } from '../../hooks/useMealPicks'
import { BackButton } from '../../components/ui/BackButton'
import { SectionTitle, StatRow, Tag } from '../../components/ui/Card'
import { inSentence } from '../../lib/week'
import { IconButton } from '../../components/ui/IconButton'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { ListSkeleton } from '../../components/ui/Skeleton'
import { toast } from '../../components/ui/Toast'
import { RecipePhoto } from '../../components/RecipePhoto'
import { PageActionBar } from '../../components/PageActionBar'
import { PickNightSheet } from '../planning/PickNightSheet'
import { IngredientsCard, Steps } from './RecipeBody'
import { MakeThisSheet } from './MakeThisSheet'
import { RecipeOptionsSheet } from './RecipeOptionsSheet'
import { errorText, recipeTime } from './recipeFormat'

// Full-bleed photo at the top of the page, under the round buttons.
function Hero({ src, alt, children }) {
  return (
    <div className="relative -mt-[max(env(safe-area-inset-top,0px),1rem)] h-[290px]">
      <RecipePhoto src={src} size={900} alt={alt} iconSize={72} loading="eager" className="h-full w-full" />
      <div className="absolute inset-x-5 top-[max(env(safe-area-inset-top,0px),1rem)] flex justify-between">{children}</div>
    </div>
  )
}

function Problem({ title, hint, action }) {
  return (
    <div className="px-5">
      <BackButton to="/cookbook" label="Back to the cookbook" />
      <EmptyState icon={BookOpen} title={title} hint={hint} action={action} />
    </div>
  )
}

export default function RecipeDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, profile } = useAuth()
  const householdId = profile?.household_id
  const userId = user?.id
  const { reimportRecipe, deleteRecipe } = useRecipes(householdId)
  // Paints at once from the cached grid row; ingredients and steps fill in
  // from the detail cache or one fetch.
  const { recipe, loading, error, refetch } = useRecipe(id)
  const match = useRecipeMatch(householdId)
  const { picks, addPick, planNight } = useMealPicks(householdId)
  const { check, ready } = useRecipeKitchen(householdId)

  const [matching, setMatching] = useState(false)
  const [matchResult, setMatchResult] = useState(null)
  const [planning, setPlanning] = useState(false)
  const [options, setOptions] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const handleMakeThis = async () => {
    setMatching(true)
    const { data, error } = await match.matchIngredients(id)
    setMatching(false)
    if (error || !data) { toast({ message: errorText(error, 'Could not check the kitchen'), tone: 'error' }); return }
    setMatchResult(data)
  }

  const handleRefresh = async () => {
    setOptions(false)
    setRefreshing(true)
    const { error } = await reimportRecipe(recipe.id, recipe.source_url)
    if (error) {
      toast({ message: errorText(error, 'Could not refresh this recipe'), tone: 'error', durationMs: 7000 })
    } else {
      await refetch()
      toast({ message: 'Recipe refreshed from its link' })
    }
    setRefreshing(false)
  }

  const handleDelete = async () => {
    const { error } = await deleteRecipe(id)
    if (!error) navigate('/cookbook')
  }

  // Planning copies the recipe's name, note and photo onto the pick.
  const asPick = () => ({ userId, recipeId: recipe.id, name: recipe.name, notes: recipe.description, imageUrl: recipe.image_url })
  const handlePlan = async (night, section) => {
    const res = await planNight(night.key, { section, values: asPick() })
    if (!res.error) toast({ message: `Planned for ${inSentence(night.label)}` })
    return res
  }
  const handleKeep = async (section) => {
    const res = await addPick({ ...asPick(), section })
    if (!res.error) toast({ message: `Added to ${section}` })
    return res
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-5 px-5">
        <BackButton to="/cookbook" label="Back to the cookbook" />
        <ListSkeleton />
      </div>
    )
  }

  // PGRST116 from .single() is a real "no such row"; anything else (offline,
  // timeout) means we just couldn't load it, which is not the same as deleted.
  if (!recipe && error && error.code !== 'PGRST116') {
    return (
      <Problem
        title="Couldn't load this recipe"
        hint="Check your connection and try again."
        action={<Button variant="secondary" onClick={() => refetch()}>Try again</Button>}
      />
    )
  }

  if (!recipe) return <Problem title="Recipe not found" hint="It may have been deleted from another phone." />

  const ingredients = recipe.ingredients || []
  const kitchen = ready && ingredients.length ? check(ingredients.map(i => String(i.name ?? ''))) : null
  const time = recipeTime(recipe)
  const stats = [
    time && { value: time, label: 'to make' },
    recipe.servings && { value: recipe.servings, label: Number(recipe.servings) === 1 ? 'serving' : 'servings' },
    kitchen && { value: `${kitchen.matched} of ${kitchen.total}`, label: 'in the kitchen' },
  ].filter(Boolean)

  return (
    <div>
      <Hero src={recipe.image_url} alt={recipe.image_url ? recipe.name : ''}>
        <BackButton to="/cookbook" label="Back to the cookbook" variant="surface" />
        <IconButton label="Recipe options" variant="surface" size={46} onClick={() => setOptions(true)}>
          <Ellipsis size={21} aria-hidden="true" />
        </IconButton>
      </Hero>

      <div className="relative -mt-[26px] flex flex-col gap-4 rounded-t-hero bg-ground px-5 pt-6">
        <div>
          <h1 className="text-balance font-heading text-[29px] font-extrabold leading-[1.06] tracking-[-0.03em] text-olive-dark">{recipe.name}</h1>
          {recipe.description && <p className="mt-2.5 text-pretty text-[15px] text-ink-2">{recipe.description}</p>}
          {recipe.tags?.length > 0 && (
            <ul aria-label="Tags" className="mt-3.5 flex flex-wrap gap-1.5">
              {recipe.tags.map(tag => <li key={tag} className="flex"><Tag>{tag}</Tag></li>)}
            </ul>
          )}
        </div>

        {stats.length > 0 && <StatRow stats={stats} className="rounded-tile bg-olive px-1.5 py-3.5" />}

        <IngredientsCard ingredients={ingredients} kitchen={kitchen} />
        {recipe.instructions && <Steps instructions={recipe.instructions} />}
        {recipe.notes && (
          <section className="mt-1 rounded-tile bg-butter p-4">
            <SectionTitle>Notes</SectionTitle>
            <p className="mt-1.5 whitespace-pre-wrap">{recipe.notes}</p>
          </section>
        )}
        {recipe.source_image_url && (
          <section className="px-1">
            <SectionTitle className="mb-2.5">Recipe source</SectionTitle>
            <img src={recipe.source_image_url} alt="The page this recipe was scanned from" loading="lazy" className="w-full rounded-row" onError={(e) => { e.currentTarget.style.display = 'none' }} />
          </section>
        )}
        {recipe.source_url && (
          <a href={recipe.source_url} target="_blank" rel="noopener noreferrer" className="flex min-h-[50px] items-center justify-center gap-2 rounded-full text-[15px] font-bold text-ink-2 active:bg-control">
            <ExternalLink size={19} aria-hidden="true" />Open the original recipe
          </a>
        )}
      </div>

      <PageActionBar>
        <Button className="flex-1 !px-3" onClick={handleMakeThis} disabled={matching}>
          <CookingPot size={19} aria-hidden="true" />{matching ? 'Checking' : 'Make this'}
        </Button>
        <Button variant="secondary" className="flex-1 !px-3" onClick={() => setPlanning(true)}>
          <CalendarPlus size={19} aria-hidden="true" />Add to plan
        </Button>
      </PageActionBar>

      <MakeThisSheet recipe={recipe} match={matchResult} onClose={() => setMatchResult(null)} actions={match} userId={userId} householdId={householdId} />
      <PickNightSheet
        open={planning}
        planned={new Map(picks.filter(p => p.planned_for).map(p => [p.planned_for, p]))}
        onPick={handlePlan}
        onKeep={handleKeep}
        onClose={() => setPlanning(false)}
      />
      <RecipeOptionsSheet
        open={options}
        recipe={recipe}
        refreshing={refreshing}
        onClose={() => setOptions(false)}
        onEdit={() => navigate(`/cookbook/${id}/edit`)}
        onRefresh={handleRefresh}
        onDelete={handleDelete}
      />
    </div>
  )
}
