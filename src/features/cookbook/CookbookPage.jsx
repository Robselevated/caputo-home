import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { BookOpen, Plus, RefreshCw, Search } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { useRecipes } from '../../hooks/useRecipes'
import { useRecipeKitchen } from '../../hooks/useRecipeKitchen'
import { useIngredientCoverage } from '../../hooks/useIngredientCoverage'
import { PageHeader } from '../../components/ui/PageHeader'
import { IconButton } from '../../components/ui/IconButton'
import { Button } from '../../components/ui/Button'
import { Pill } from '../../components/ui/Pill'
import { SearchBar } from '../../components/ui/Field'
import { SectionTitle } from '../../components/ui/Card'
import { Sheet } from '../../components/ui/Sheet'
import { EmptyState } from '../../components/ui/EmptyState'
import { toast } from '../../components/ui/Toast'
import { RecipeGrid, GridSkeleton } from './RecipeGrid'
import { RecipeShelf } from './RecipeShelf'
import { COLLECTIONS, collectionFor, pickCollection } from './shelves'
import { AddRecipeSheet } from './AddRecipeSheet'
import { errorText, plural } from './recipeFormat'

export default function CookbookPage() {
  const navigate = useNavigate()
  const { user, profile } = useAuth()
  const householdId = profile?.household_id
  const userId = user?.id
  const { recipes, loading, importRecipe, reimportRecipe, createRecipe } = useRecipes(householdId)
  const coverage = useIngredientCoverage(householdId, recipes)
  const { ingredientsOf } = useRecipeKitchen(householdId)

  // The tab lives in the URL so coming back from a recipe lands on it again.
  const [params, setParams] = useSearchParams()
  const tab = collectionFor(params.get('tab'))
  const setTab = (key) => setParams(key ? { tab: key } : {}, { replace: true })

  const [search, setSearch] = useState('')
  const [adding, setAdding] = useState(false)
  const [refreshingId, setRefreshingId] = useState(null)
  const [confirmBulk, setConfirmBulk] = useState(false)
  const [bulk, setBulk] = useState(null)

  // "Ready to cook" means every ingredient matched something in the kitchen.
  const readyIds = useMemo(
    () => new Set(recipes.filter(r => coverage[r.id]?.total > 0 && coverage[r.id].percentage === 100).map(r => r.id)),
    [recipes, coverage]
  )

  // Every tab's recipes, for the counts on the bar and the swipe row.
  const collections = useMemo(() => {
    const today = new Date()
    return new Map(COLLECTIONS.map(c => [c.key, pickCollection(c.key, recipes, { readyIds, today })]))
  }, [recipes, readyIds])

  // All (and search, across everything) is the grid; a tab is a swipe row
  // with the same recipes as a grid underneath, for scrolling instead.
  const query = search.trim().toLowerCase()
  const gridRecipes = useMemo(() => {
    const matches = (r) => r.name.toLowerCase().includes(query) || ingredientsOf(r.id).some(n => n.toLowerCase().includes(query))
    return recipes.filter(r => !query || matches(r)).sort((a, b) => a.name.localeCompare(b.name))
  }, [recipes, query, ingredientsOf])
  const showTab = tab && !query
  const tabRecipes = showTab ? collections.get(tab.key) : []

  // Linked recipes with a gap the original page may fill. Refreshing here only
  // ever fills gaps; replacing a recipe is on its own page, behind a question.
  const gaps = useMemo(() => recipes.filter(r => r.source_url && (!r.image_url || (!r.prep_time && !r.cook_time))), [recipes])
  const filtering = query.length > 0 || !!tab
  const booting = loading && recipes.length === 0

  const subtitle = booting
    ? 'Loading'
    : recipes.length === 0
      ? 'No recipes yet'
      : `${plural(recipes.length, 'recipe')}${readyIds.size ? `, ${readyIds.size} ready to cook` : ''}`

  const open = (recipe) => navigate(`/cookbook/${recipe.id}`)

  const handleImport = async (url) => {
    const res = await importRecipe(url, userId)
    if (res.data?.id) {
      setAdding(false)
      if (res.duplicate) toast({ message: `${res.data.name} is already in the cookbook` })
      navigate(`/cookbook/${res.data.id}`)
    }
    return res
  }

  const handleCreate = async (recipe) => {
    const res = await createRecipe(recipe, userId)
    if (!res.error) {
      setAdding(false)
      toast({ message: `${recipe.name} saved to the cookbook` })
    }
    return res
  }

  const handleRefresh = async (recipe) => {
    if (!recipe.source_url || refreshingId) return
    setRefreshingId(recipe.id)
    const { error } = await reimportRecipe(recipe.id, recipe.source_url, { fillOnly: true })
    setRefreshingId(null)
    if (error) toast({ message: errorText(error, `Could not refresh ${recipe.name}`), tone: 'error' })
  }

  const runBulk = async () => {
    setConfirmBulk(false)
    const list = gaps
    const failed = []
    let done = 0
    for (let i = 0; i < list.length; i++) {
      setBulk({ current: i + 1, total: list.length })
      let res
      try {
        res = await reimportRecipe(list[i].id, list[i].source_url, { fillOnly: true })
      } catch (error) {
        res = { error }
      }
      if (!res?.error) { done += 1; continue }
      if (res.rateLimited) {
        setBulk(null)
        toast({ message: `Checked ${done} of ${plural(list.length, 'recipe')}. That's the limit for now, try the rest in an hour.`, durationMs: 8000 })
        return
      }
      failed.push(list[i].name)
    }
    setBulk(null)
    if (failed.length === 0) {
      toast({ message: `Checked ${plural(list.length, 'recipe')} for missing details` })
    } else {
      const names = failed.length <= 3 ? `: ${failed.join(', ')}` : ''
      toast({
        message: `Checked ${plural(done, 'recipe')}. ${plural(failed.length, 'recipe')} could not be read${names}`,
        tone: 'error',
        durationMs: 8000,
      })
    }
  }

  return (
    <div className="flex flex-col gap-4 px-5">
      <PageHeader
        title="Cookbook"
        subtitle={subtitle}
        action={
          <IconButton label="Add a recipe" variant="control" size={46} onClick={() => setAdding(true)}>
            <Plus size={21} aria-hidden="true" />
          </IconButton>
        }
      />

      <SearchBar label="Search recipes" placeholder="Recipe or ingredient" value={search} onChange={(e) => setSearch(e.target.value)} enterKeyHint="search" />

      {recipes.length > 0 && !query && (
        <div role="group" aria-label="Recipe tabs" className="-mx-5 -mt-1 flex gap-2 overflow-x-auto px-5 no-scrollbar">
          <Pill active={!tab} onClick={() => setTab(null)}>All</Pill>
          {COLLECTIONS.map(c => (
            <Pill key={c.key} active={tab?.key === c.key} onClick={() => setTab(c.key)}>
              {c.label} <span className="ml-0.5 font-medium">{collections.get(c.key).length}</span>
            </Pill>
          ))}
        </div>
      )}

      {booting ? (
        <GridSkeleton />
      ) : showTab ? (
        tabRecipes.length === 0 ? (
          <EmptyState icon={BookOpen} title={`Nothing in ${tab.label} yet`} hint={`${tab.empty ?? 'Add a recipe and it will show up here'}.`} />
        ) : (
          <>
            <RecipeShelf key={tab.key} title={tab.title ?? tab.label} recipes={tabRecipes} onOpen={open} />
            <section aria-label={`Every ${tab.label} recipe`}>
              <RecipeGrid recipes={tabRecipes} coverage={coverage} refreshingId={refreshingId} onOpen={open} onRefresh={handleRefresh} />
            </section>
          </>
        )
      ) : gridRecipes.length === 0 ? (
        <EmptyState
          icon={query ? Search : BookOpen}
          title={query ? 'No recipes match' : 'No recipes yet'}
          hint={query ? 'Try a shorter word.' : 'Tap the plus to add one from a link, by typing, or from a photo.'}
        />
      ) : (
        <>
        {!query && collections.get('ready').length > 0 && <RecipeShelf key="all" title="Ready to cook now" recipes={collections.get('ready')} onOpen={open} />}
        <section aria-label={query ? 'Search results' : 'All recipes'} className="mt-1">
          <SectionTitle className="mb-2.5">{query ? 'Search results' : 'Every recipe'}</SectionTitle>
          <RecipeGrid recipes={gridRecipes} coverage={coverage} refreshingId={refreshingId} onOpen={open} onRefresh={handleRefresh} />
        </section>
        </>
      )}

      {gaps.length > 0 && !filtering && (
        <Button variant="ghost" onClick={() => setConfirmBulk(true)} disabled={!!bulk}>
          <RefreshCw size={19} aria-hidden="true" className={bulk ? 'animate-spin' : ''} />
          {bulk ? `Checking ${bulk.current} of ${bulk.total}` : `Fill in ${plural(gaps.length, 'recipe')} missing details`}
        </Button>
      )}

      <AddRecipeSheet open={adding} onClose={() => setAdding(false)} householdId={householdId} onImport={handleImport} onCreate={handleCreate} />

      <Sheet
        open={confirmBulk}
        onClose={() => setConfirmBulk(false)}
        title="Fill in missing details?"
        footer={
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setConfirmBulk(false)}>Not now</Button>
            <Button className="flex-1" onClick={runBulk}>Fill them in</Button>
          </div>
        }
      >
        <p className="pb-2 text-ink-2">
          This reads the original links again for {plural(gaps.length, 'recipe')} with no photo or cooking time. It only fills in what is blank. Nothing you have is changed.
        </p>
      </Sheet>
    </div>
  )
}
