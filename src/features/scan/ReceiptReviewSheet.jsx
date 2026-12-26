import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Sheet } from '../../components/ui/Sheet'
import { Button } from '../../components/ui/Button'
import { Card, SectionTitle } from '../../components/ui/Card'
import { PillGroup } from '../../components/ui/Pill'
import { CheckCircle } from '../../components/ui/CheckCircle'
import { FieldGroup } from '../../components/ui/Field'
import { supabase } from '../../lib/supabase'
import { queryClient } from '../../lib/queryClient'
import { keys, STALE } from '../../queries/keys'
import { fetchGroceryWithPending } from '../../queries/pending'
import { LOCATIONS, LOCATION_LABELS, inPlace } from '../kitchen/locations'
import { ScanItemRow } from './ScanItemRow'
import { prepareItems, toConfirmed, withLocation } from './scanItems'

const EMPTY = []
const norm = (name) => name.trim().toLowerCase()
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
const locationOptions = (current) => [...new Set([...LOCATIONS, current])]

function ListRow({ item, off, onToggle }) {
  return (
    <div className="flex min-h-[48px] items-center gap-1">
      <CheckCircle checked={off} label={`Take ${item.name} off the list`} className="-ml-2.5" onClick={onToggle} />
      <span className="min-w-0 flex-1 truncate font-semibold">{item.name}</span>
      <span className="shrink-0 text-sm text-ink-2">{off ? 'Coming off' : 'Staying on'}</span>
    </div>
  )
}

// Review of a receipt scan: what goes into the kitchen (per location) and
// which grocery rows come off the list because they were bought. Same props
// GroceryPage has always passed.
export default function ReceiptReview({ items, onConfirm, onCancel, householdId }) {
  const [rows, setRows] = useState(() => prepareItems(items, (item) => item.location || 'pantry'))
  const [expandedId, setExpandedId] = useState(null)
  const [kept, setKept] = useState(() => new Set())
  const [saving, setSaving] = useState(false)
  const [failedNames, setFailedNames] = useState([])

  // Same cache entry the Grocery page reads, so this is free when it is warm.
  const { data: grocery = EMPTY } = useQuery({
    queryKey: keys.grocery(householdId),
    queryFn: () => fetchGroceryWithPending(supabase, householdId),
    enabled: !!householdId,
    staleTime: STALE.grocery,
  })

  const patch = (id, changes) => setRows(prev => prev.map(r => (r._id === id ? { ...r, ...changes } : r)))
  const toggleKept = (id) => setKept(prev => {
    const next = new Set(prev)
    if (next.has(id)) next.delete(id); else next.add(id)
    return next
  })

  const included = rows.filter(r => r.included)
  const wanted = new Set(included.map(r => norm(r.name)))
  const matches = grocery.filter(g => wanted.has(norm(g.name)))
  const groups = [...new Set([...LOCATIONS, ...rows.map(r => r.location)])]
    .map(loc => [loc, rows.filter(r => r.location === loc)])
    .filter(([, locRows]) => locRows.length > 0)

  const confirm = async () => {
    setSaving(true)
    setFailedNames([])
    try {
      const byLocation = new Map()
      for (const row of included) {
        const loc = row.location || 'pantry'
        if (!byLocation.has(loc)) byLocation.set(loc, [])
        byLocation.get(loc).push([row, toConfirmed(row)])
      }
      const savedNames = new Set()
      const failedIds = new Set()
      for (const [loc, pairs] of byLocation) {
        let result
        try {
          result = await onConfirm(pairs.map(([, c]) => c), loc, { close: false })
        } catch {
          result = { saved: [], failed: pairs.map(([, c]) => c) }
        }
        // An onConfirm that reports nothing is treated as all saved.
        const failed = result?.failed ?? []
        for (const [row, c] of pairs) {
          if (failed.includes(c)) failedIds.add(row._id)
          else savedNames.add(norm(row.name))
        }
      }

      // Only what actually reached the kitchen comes off the list. Re-read the
      // list rather than trusting the cache, so a row the other phone added
      // mid-review still comes off. `kept` is what was unchecked.
      if (savedNames.size > 0 && householdId) {
        const { data } = await supabase.from('grocery_items').select('id, name').eq('household_id', householdId)
        const ids = (data ?? []).filter(g => savedNames.has(norm(g.name)) && !kept.has(g.id)).map(g => g.id)
        if (ids.length > 0) {
          await supabase.from('grocery_items').delete().in('id', ids)
          queryClient.invalidateQueries({ queryKey: keys.grocery(householdId) })
        }
      }

      if (failedIds.size === 0) {
        onCancel()
        return
      }
      // Keep the sheet open with just the failures so Add retries them.
      setFailedNames(rows.filter(r => failedIds.has(r._id)).map(r => r.name))
      setRows(prev => prev.filter(r => failedIds.has(r._id)))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Sheet
      open
      onClose={onCancel}
      title={`Found ${plural(rows.length, 'item')}`}
      footer={
        <div className="flex gap-2">
          <Button variant="secondary" onClick={onCancel} disabled={saving}>Discard</Button>
          <Button className="flex-1" onClick={confirm} disabled={saving || included.length === 0}>
            {saving ? `Adding ${included.length}` : `Add ${included.length} to the kitchen`}
          </Button>
        </div>
      }
    >
      <p className="pb-4 text-[15px] text-ink-2">Tap a name to fix it or move it. Anything you bought comes off the list.</p>
      {failedNames.length > 0 && (
        <p role="alert" className="mb-3 rounded-row bg-danger-tile px-4 py-3 text-sm font-semibold text-danger-ink">
          Couldn't add {failedNames.join(', ')}. They're still on the list. Tap Add to try again.
        </p>
      )}
      <div className="flex flex-col gap-4">
        <section>
          <SectionTitle className="mb-2.5">Adding to the kitchen</SectionTitle>
          <div className="flex flex-col gap-3">
            {groups.map(([loc, locRows]) => (
              <Card key={loc} className="pl-3.5 pr-1.5 pt-3">
                <h3 className="text-sm font-semibold text-ink-2">Goes in {inPlace(loc)}</h3>
                <div>
                  {locRows.map(row => (
                    <ScanItemRow
                      key={row._id}
                      item={row}
                      expanded={expandedId === row._id}
                      onToggle={() => patch(row._id, { included: !row.included })}
                      onExpand={() => setExpandedId(prev => (prev === row._id ? null : row._id))}
                      onChange={(changes) => patch(row._id, changes)}
                      leadingFields={
                        <FieldGroup label="Goes in the">
                          <PillGroup options={locationOptions(row.location)} value={row.location} labelOf={(l) => LOCATION_LABELS[l] || l} onChange={(l) => patch(row._id, withLocation(row, l))} />
                        </FieldGroup>
                      }
                    />
                  ))}
                </div>
              </Card>
            ))}
          </div>
        </section>

        <section className="rounded-tile bg-sage px-4 pb-2 pt-3.5">
          <SectionTitle className="mb-1">Coming off the grocery list</SectionTitle>
          {matches.length === 0
            ? <p className="pb-2 pt-1 text-sm text-ink">Nothing on the list matches these items.</p>
            : matches.map(g => <ListRow key={g.id} item={g} off={!kept.has(g.id)} onToggle={() => toggleKept(g.id)} />)}
        </section>
      </div>
    </Sheet>
  )
}
