import { useState } from 'react'
import { CookingPot, ShoppingCart } from 'lucide-react'
import { Sheet } from '../../components/ui/Sheet'
import { Button } from '../../components/ui/Button'
import { CheckCircle } from '../../components/ui/CheckCircle'
import { SectionTitle } from '../../components/ui/Card'
import { toast } from '../../components/ui/Toast'
import { errorText, ingredientDetail, plural } from './recipeFormat'

const LOCATION_HINT = {
  pantry: 'In the pantry',
  fridge: 'In the fridge',
  freezer: 'In the freezer',
  home_goods: 'On hand',
}

// Every ingredient in recipe order, tagged with whether the kitchen check
// found it. Rows without a position keep the have-then-need order.
function allRows(match) {
  const rows = [
    ...match.inInventory.map((item) => ({ ...item, have: true })),
    ...match.missing.map((item) => ({ ...item, have: false })),
  ]
  return rows
    .map((row, i) => ({ row, i }))
    .sort((a, b) => (a.row.position ?? a.i) - (b.row.position ?? b.i) || a.i - b.i)
    .map(({ row }) => row)
}

const rowKey = (row, i) => row.id ?? `row-${i}`

function IngredientRow({ row, checked, onToggle }) {
  const amount = ingredientDetail(row)
  return (
    <div className="flex min-h-[58px] items-center gap-1 border-t border-hairline">
      <CheckCircle checked={checked} label={`Add ${row.name} to grocery list`} className="-ml-2.5" onClick={onToggle} />
      <div className="min-w-0 flex-1 py-2">
        <p className="font-semibold">
          <span>{row.name}</span>{amount && <span className="font-normal text-ink-2">, {amount}</span>}
        </p>
        <p className={`text-sm ${row.have ? 'text-good' : 'text-danger-ink'}`}>
          {row.have ? LOCATION_HINT[row.inventoryItem?.location] || 'In the kitchen' : 'Not in the kitchen'}
        </p>
      </div>
    </div>
  )
}

function Rows({ items, detail }) {
  return items.map((item, i) => (
    <div key={item.id ?? i} className="border-t border-hairline py-2.5">
      <p className="font-semibold">{item.name}</p>
      <p className={`text-sm ${item.newQty === 0 ? 'font-semibold text-danger-ink' : 'text-ink-2'}`}>{detail(item)}</p>
    </div>
  ))
}

// Why "I made this" left a row alone, from the consume result's reason codes.
function skipText(item) {
  if (item.reason === 'no amount') return 'Skipped: no amount in the recipe'
  if (item.reason === 'units differ') return item.detail ? `Skipped: units differ, ${item.detail}` : 'Skipped: units differ'
  return item.reason ? `Skipped: ${item.reason}` : 'Skipped'
}

function UpdateSummary({ result }) {
  const unit = (item) => item.inventoryItem?.unit || ''
  return (
    <section>
      <SectionTitle className="mb-2">{result.failed?.length ? 'Kitchen partly updated' : 'Kitchen updated'}</SectionTitle>
      {result.failed?.length > 0 && <Rows items={result.failed} detail={() => 'Did not save, still at the old amount'} />}
      <Rows items={result.decremented} detail={(it) => (it.newQty === 0 ? `${it.oldQty} to 0 ${unit(it)}, now out` : `${it.oldQty} to ${it.newQty} ${unit(it)}`)} />
      <Rows items={result.skipped} detail={skipText} />
      {result.nowOut.length > 0 && (
        <p className="mt-2 rounded-row bg-danger-tile px-3.5 py-3 text-[15px] font-semibold text-danger-ink">Now out: {result.nowOut.map(i => i.name).join(', ')}</p>
      )}
    </section>
  )
}

// Inner body is its own component so its state resets every time the sheet
// opens with a new match result.
function MakeThisBody({ recipe, match, onClose, actions, userId, householdId }) {
  // `useRecipe` on the match hook is the "we cooked this" action, not a hook.
  const { addMissingToGroceryList, useRecipe: consumeRecipe, addDepletedToGroceryList } = actions
  const [rows] = useState(() => allRows(match))
  // Keys of the rows that will go on the grocery list. The kitchen's "missing"
  // rows start checked; the kitchen is often out of date, so any row can be
  // toggled before adding.
  const [selected, setSelected] = useState(() => new Set(rows.map((row, i) => (row.have ? null : rowKey(row, i))).filter(Boolean)))
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)

  const toggle = (key) => setSelected((prev) => {
    const next = new Set(prev)
    if (next.has(key)) next.delete(key); else next.add(key)
    return next
  })

  const addChecked = async () => {
    const items = rows.filter((row, i) => selected.has(rowKey(row, i)))
    setBusy(true)
    const res = await addMissingToGroceryList(items, recipe.name, userId, householdId)
    setBusy(false)
    if (res?.error) { toast({ message: errorText(res.error, 'Could not add those to the list'), tone: 'error' }); return }
    if (!res?.added) { toast({ message: 'Nothing to add from those', tone: 'error' }); return }
    toast({ message: `Added ${plural(res.added, 'item')} to the grocery list` })
    onClose()
  }

  const makeIt = async () => {
    setBusy(true)
    const r = await consumeRecipe(match, recipe.name, userId)
    setBusy(false)
    setResult(r)
    if (r?.failedCount > 0) {
      toast({ message: `${plural(r.failedCount, 'kitchen update')} did not save. Check your connection and try again.`, tone: 'error', durationMs: 6000 })
    }
  }

  const addDepleted = async () => {
    setBusy(true)
    const { error } = await addDepletedToGroceryList(result.nowOut, recipe.name, userId)
    setBusy(false)
    if (error) { toast({ message: errorText(error, 'Could not add those to the list'), tone: 'error' }); return }
    toast({ message: `Added ${plural(result.nowOut.length, 'item')} to the grocery list` })
    onClose()
  }

  return (
    <div className="flex flex-col gap-4 pb-2">
      {!result && (
        <>
          <p className="text-[15px] text-ink-2">Checked items go on the grocery list. Uncheck what you already have.</p>
          <div>
            {rows.map((row, i) => {
              const key = rowKey(row, i)
              return <IngredientRow key={key} row={row} checked={selected.has(key)} onToggle={() => toggle(key)} />
            })}
          </div>
        </>
      )}

      {result && <UpdateSummary result={result} />}

      <div className="sticky -bottom-3 -mx-5 -mb-5 flex flex-col gap-2 bg-ground px-5 pb-3 pt-3">
        {!result && (
          <Button onClick={addChecked} disabled={busy || selected.size === 0}>
            <ShoppingCart size={19} aria-hidden="true" />Add {selected.size} to grocery list
          </Button>
        )}
        {!result && match.inInventory.length > 0 && (
          <Button variant="secondary" onClick={makeIt} disabled={busy}><CookingPot size={19} aria-hidden="true" />{busy ? 'Updating the kitchen' : 'I made this'}</Button>
        )}
        {result && result.nowOut.length > 0 && (
          <Button onClick={addDepleted} disabled={busy}>
            <ShoppingCart size={19} aria-hidden="true" />Add {result.nowOut.length} to grocery list
          </Button>
        )}
        {result && <Button variant="secondary" onClick={onClose}>Done</Button>}
      </div>
    </div>
  )
}

// "Make this": every ingredient as a checklist, with what the kitchen lacks
// pre-checked, then the option to add the checked rows to the grocery list or
// consume the recipe (decrement inventory) and shop for what ran out.
export function MakeThisSheet({ recipe, match, onClose, actions, userId, householdId }) {
  return (
    <Sheet open={!!match} onClose={onClose} title="Make this">
      {match && <MakeThisBody recipe={recipe} match={match} onClose={onClose} actions={actions} userId={userId} householdId={householdId} />}
    </Sheet>
  )
}
