import { useCallback, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { buildInventoryIndex, cleanGroceryName, hasMatch } from '../lib/ingredientMatch'
import { normalizeName } from '../lib/normalizeName'
import { keys, STALE } from '../queries/keys'
import { fetchRecipeIngredients } from '../queries/fetchers'
import { fetchGroceryWithPending, fetchInventoryWithPending } from '../queries/pending'

const EMPTY = []

// A recipe's ingredients against the kitchen and the grocery list, from the
// shared caches. `ingredientsOf(recipeId)` lists names; `check(names)` answers
// what is in the kitchen, what is missing, and what still has to be bought
// because it is not on the list either. Until `ready`, everything would look
// missing, so wait for it before showing an answer.
export function useRecipeKitchen(householdId) {
  const { data: ingredients = EMPTY, isSuccess: haveRecipes } = useQuery({
    queryKey: keys.recipeIngredients(householdId),
    queryFn: () => fetchRecipeIngredients(supabase, householdId),
    enabled: !!householdId,
    staleTime: STALE.recipeIngredients,
  })
  const { data: inventory = EMPTY, isSuccess: haveKitchen } = useQuery({
    queryKey: keys.inventory(householdId),
    queryFn: () => fetchInventoryWithPending(supabase, householdId),
    enabled: !!householdId,
    staleTime: STALE.inventory,
  })
  const { data: grocery = EMPTY } = useQuery({
    queryKey: keys.grocery(householdId),
    queryFn: () => fetchGroceryWithPending(supabase, householdId),
    enabled: !!householdId,
    staleTime: STALE.grocery,
  })

  const byRecipe = useMemo(() => {
    const map = new Map()
    for (const { recipe_id, name } of ingredients) {
      if (!map.has(recipe_id)) map.set(recipe_id, [])
      map.get(recipe_id).push(String(name ?? ''))
    }
    return map
  }, [ingredients])

  const check = useMemo(() => {
    const index = buildInventoryIndex(new Set(inventory.map(i => String(i.name ?? '').toLowerCase())))
    const listed = new Set(grocery.filter(i => !i.checked).map(i => normalizeName(i.name)))
    return (names) => {
      const missing = new Set(names.filter(n => !hasMatch(n, index)))
      const onList = new Set([...missing].filter(n => listed.has(normalizeName(cleanGroceryName(n)))))
      const need = names.filter(n => missing.has(n))
      return { total: names.length, matched: names.length - need.length, missing, onList, toBuy: need.filter(n => !onList.has(n)).length }
    }
  }, [inventory, grocery])

  const ingredientsOf = useCallback((id) => byRecipe.get(id) ?? EMPTY, [byRecipe])

  return { ingredientsOf, check, ready: haveRecipes && haveKitchen }
}
