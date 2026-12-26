import { useMemo, useState } from 'react'
import { Search, Plus, BookOpen } from 'lucide-react'
import { Sheet } from '../../components/ui/Sheet'
import { Button } from '../../components/ui/Button'
import { PillGroup } from '../../components/ui/Pill'
import { SegmentedControl } from '../../components/ui/SegmentedControl'
import { Field, FieldGroup, Input, SearchBar } from '../../components/ui/Field'
import { EmptyState } from '../../components/ui/EmptyState'
import { RecipePhoto } from '../../components/RecipePhoto'
import { recipeTime } from '../cookbook/recipeFormat'
import { CookPicker } from './CookPicker'

const MODES = [
  { value: 'cookbook', label: 'From the cookbook' },
  { value: 'quick', label: 'Quick idea' },
]

function RecipeChoice({ recipe, disabled, onPick }) {
  const detail = [recipeTime(recipe), ...(recipe.tags ?? []).slice(0, 2)].filter(Boolean).join(', ')
  return (
    <li className="border-t border-hairline">
      <button type="button" aria-label={`Add ${recipe.name}`} disabled={disabled} onClick={onPick} className="flex min-h-[66px] w-full items-center gap-3.5 text-left disabled:opacity-40">
        <RecipePhoto src={recipe.image_url} size={160} className="h-[50px] w-[50px] rounded-sm2" />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{recipe.name}</span>
          {detail && <span className="block truncate text-sm text-ink-2">{detail}</span>}
        </span>
        <Plus size={20} aria-hidden="true" />
      </button>
    </li>
  )
}

// Keyed per open from the sheet so every field starts fresh. With `plannedFor`
// the pick goes straight onto that calendar day and the section is who cooks.
function AddPickForm({ initialSection, sections, recipes, plannedFor, onAdd, onClose }) {
  const [section, setSection] = useState(initialSection)
  const [mode, setMode] = useState('cookbook')
  const [search, setSearch] = useState('')
  const [name, setName] = useState('')
  const [notes, setNotes] = useState('')
  const [adding, setAdding] = useState(false)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return q ? recipes.filter(r => r.name.toLowerCase().includes(q)) : recipes
  }, [recipes, search])

  // The hook toasts on failure; the sheet stays open so a typed idea survives
  // and Add can be tapped again.
  const submit = async (values) => {
    setAdding(true)
    let res
    try {
      res = await onAdd({ ...values, section, ...(plannedFor ? { plannedFor } : {}) })
    } catch (error) {
      res = { error }
    } finally {
      setAdding(false)
    }
    if (!res?.error) onClose()
  }

  const submitQuick = (e) => {
    e.preventDefault()
    const clean = name.trim()
    if (!clean) return
    submit({ recipeId: null, name: clean, notes: notes.trim() || null, imageUrl: null })
  }

  return (
    <div className="flex flex-col gap-4 pb-2">
      {plannedFor ? (
        <CookPicker value={section} onChange={setSection} />
      ) : (
        <FieldGroup label="Add to">
          <PillGroup options={sections} value={section} onChange={setSection} />
        </FieldGroup>
      )}

      <SegmentedControl label="How to add" options={MODES} value={mode} onChange={setMode} />

      {mode === 'cookbook' ? (
        <div className="flex flex-col gap-2.5">
          <SearchBar label="Search recipes" placeholder="Search recipes" value={search} onChange={(e) => setSearch(e.target.value)} enterKeyHint="search" />
          {recipes.length === 0 ? (
            <EmptyState icon={BookOpen} title="No recipes yet" hint="Import one in the Cookbook, or add a quick idea." />
          ) : filtered.length === 0 ? (
            <EmptyState icon={Search} title="No matches" hint="Try a shorter word, or add it as a quick idea." />
          ) : (
            <ul>
              {filtered.map(r => (
                <RecipeChoice
                  key={r.id}
                  recipe={r}
                  disabled={adding}
                  onPick={() => submit({ recipeId: r.id, name: r.name, notes: r.description, imageUrl: r.image_url })}
                />
              ))}
            </ul>
          )}
        </div>
      ) : (
        <form onSubmit={submitQuick} className="flex flex-col gap-4">
          <Field label="Name" htmlFor="pick-name">
            <Input id="pick-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Taco Tuesday" autoComplete="off" required />
          </Field>
          <Field label="Notes" htmlFor="pick-notes">
            <Input id="pick-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Use the leftover chicken" />
          </Field>
          <Button type="submit" disabled={!name.trim() || adding}>
            {adding ? 'Adding' : plannedFor ? 'Plan it' : `Add to ${section}`}
          </Button>
        </form>
      )}
    </div>
  )
}

export function AddPickSheet({ open, section, sections, recipes, plannedFor, title = 'Add a pick', onClose, onAdd }) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      {open && <AddPickForm initialSection={section} sections={sections} recipes={recipes} plannedFor={plannedFor} onAdd={onAdd} onClose={onClose} />}
    </Sheet>
  )
}
