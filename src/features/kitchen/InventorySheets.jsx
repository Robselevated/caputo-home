import { useState } from 'react'
import { ShoppingCart, Trash2 } from 'lucide-react'
import { Sheet } from '../../components/ui/Sheet'
import { Button } from '../../components/ui/Button'
import { Field, FieldGroup, Input, Select } from '../../components/ui/Field'
import { PillGroup } from '../../components/ui/Pill'
import { QuantityField } from '../../components/ui/QuantityField'
import { TAXONOMY, DEFAULT_UNITS, UNITS } from '../../lib/constants'
import { LOCATION_LABELS, inPlace } from './locations'

function unitOptions(location, current) {
  const set = new Set([...UNITS, ...Object.values(DEFAULT_UNITS[location] || {})])
  if (current) set.add(current)
  return [...set]
}

// Shared form for adding and editing a kitchen item. Category drives the
// subcategory list and the default unit, as the taxonomy says.
function InventoryForm({ location, initial, submitLabel, onSubmit, extra, autoFocusName = false }) {
  const taxonomy = TAXONOMY[location] || {}
  const categories = Object.keys(taxonomy)
  const [name, setName] = useState(initial.name || '')
  const [qty, setQty] = useState(initial.qty ?? 1)
  const [category, setCategory] = useState(initial.category || '')
  const [subcategory, setSubcategory] = useState(initial.subcategory || '')
  const [unit, setUnit] = useState(initial.unit || '')
  const [notes, setNotes] = useState(initial.notes || '')
  const subcategories = category && taxonomy[category] ? taxonomy[category] : null

  const changeCategory = (cat) => {
    setCategory(cat)
    setSubcategory('')
    setUnit(DEFAULT_UNITS[location]?.[cat] || unit || 'count')
  }

  const submit = (e) => {
    e.preventDefault()
    const clean = name.trim()
    if (!clean || !category) return
    const n = Number(qty)
    onSubmit({
      name: clean,
      qty: Number.isFinite(n) && n >= 0 ? n : 1,
      unit: unit || DEFAULT_UNITS[location]?.[category] || 'count',
      category,
      subcategory: subcategory || null,
      notes: notes.trim() || null,
    })
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 pb-2">
      <Field label="Name" htmlFor="inv-name">
        <Input id="inv-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" required autoFocus={autoFocusName} />
      </Field>
      <FieldGroup label="Category">
        <PillGroup options={categories.includes(category) || !category ? categories : [...categories, category]} value={category} onChange={changeCategory} />
      </FieldGroup>
      {subcategories && (
        <Field label="Type" htmlFor="inv-subcategory">
          <Select id="inv-subcategory" value={subcategory} onChange={(e) => setSubcategory(e.target.value)}>
            <option value="">Any</option>
            {subcategories.map(s => <option key={s} value={s}>{s}</option>)}
          </Select>
        </Field>
      )}
      <QuantityField id="inv-qty" value={qty} onChange={setQty} min={0} />
      <FieldGroup label="Unit">
        <PillGroup scroll options={unitOptions(location, unit)} value={unit} onChange={setUnit} />
      </FieldGroup>
      <Field label="Notes" htmlFor="inv-notes">
        <Input id="inv-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Opened, brand, best by" />
      </Field>
      {extra}
      <Button type="submit" disabled={!name.trim() || !category}>{submitLabel}</Button>
    </form>
  )
}

export function InventoryAddSheet({ open, location, onClose, onAdd }) {
  const label = LOCATION_LABELS[location]
  return (
    <Sheet open={open} onClose={onClose} title={`Add to ${label}`}>
      {open && (
        <InventoryForm
          location={location}
          initial={{ qty: 1 }}
          submitLabel={`Add to ${label}`}
          autoFocusName
          onSubmit={(values) => { onAdd(values); onClose() }}
        />
      )}
    </Sheet>
  )
}

export function InventoryEditSheet({ item, onClose, onSave, onDelete, onBuy }) {
  return (
    <Sheet open={!!item} onClose={onClose} title="Edit item">
      {item && (
        <InventoryForm
          key={item.id}
          location={item.location}
          initial={item}
          submitLabel="Save"
          onSubmit={(values) => { onSave(item.id, values); onClose() }}
          extra={
            <div className="flex gap-2">
              <Button variant="secondary" className="flex-1 !px-2.5" onClick={() => { onBuy(item); onClose() }}>
                <ShoppingCart size={19} aria-hidden="true" />Add to list
              </Button>
              <Button variant="danger" className="flex-1 !px-2.5" onClick={() => { onDelete(item); onClose() }}>
                <Trash2 size={19} aria-hidden="true" />Delete
              </Button>
            </div>
          }
        />
      )}
    </Sheet>
  )
}

// Shown when the last one is taken: nothing changes until an answer is picked.
export function UsedUpSheet({ item, onClose, onBuy, onRemove }) {
  return (
    <Sheet open={!!item} onClose={onClose} title="Used it up?">
      {item && (
        <div className="flex flex-col gap-4 pb-2">
          <p className="text-ink-2">That was the last of the {item.name} in {inPlace(item.location)}.</p>
          <div className="flex flex-col gap-2">
            <Button onClick={() => { onBuy(item); onRemove(item); onClose() }}><ShoppingCart size={19} aria-hidden="true" />Yes, add to grocery list</Button>
            <Button variant="secondary" onClick={() => { onRemove(item); onClose() }}>Yes, just remove it</Button>
            <Button variant="ghost" onClick={onClose}>No, keep it</Button>
          </div>
        </div>
      )}
    </Sheet>
  )
}
