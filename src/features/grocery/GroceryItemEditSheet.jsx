import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Sheet } from '../../components/ui/Sheet'
import { Button } from '../../components/ui/Button'
import { Field, FieldGroup, Input } from '../../components/ui/Field'
import { PillGroup } from '../../components/ui/Pill'
import { QuantityField } from '../../components/ui/QuantityField'
import { STORES, UNITS } from '../../lib/constants'
import { storeLabel } from './storeTheme'

function EditForm({ item, onSave, onDelete, onClose }) {
  const [name, setName] = useState(item.name)
  const [qty, setQty] = useState(item.qty ?? 1)
  const [unit, setUnit] = useState(item.unit || '')
  const [store, setStore] = useState(storeLabel(item.store))
  const [notes, setNotes] = useState(item.notes || '')
  const stores = STORES.includes(store) ? STORES : [...STORES, store]
  const units = unit && !UNITS.includes(unit) ? [...UNITS, unit] : UNITS

  const submit = (e) => {
    e.preventDefault()
    const clean = name.trim()
    if (!clean) return
    const n = Number(qty)
    onSave(item.id, {
      name: clean,
      qty: Number.isFinite(n) && n > 0 ? n : 1,
      unit: unit || null,
      store: store === 'Grocery Store' ? null : store,
      notes: notes.trim() || null,
    })
    onClose()
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 pb-2">
      <Field label="Name" htmlFor="edit-name">
        <Input id="edit-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" required />
      </Field>
      <QuantityField id="edit-qty" value={qty} onChange={setQty} />
      <FieldGroup label="Unit">
        <PillGroup scroll options={units} value={unit} onChange={(u) => setUnit(u === unit ? '' : u)} />
      </FieldGroup>
      <FieldGroup label="Store">
        <PillGroup options={stores} value={store} onChange={setStore} />
      </FieldGroup>
      <Field label="Notes" htmlFor="edit-notes">
        <Input id="edit-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Brand, size, substitutions" />
      </Field>
      <Button variant="danger" onClick={() => { onDelete(item); onClose() }}><Trash2 size={19} aria-hidden="true" />Remove from the list</Button>
      <Button type="submit">Save</Button>
    </form>
  )
}

export function GroceryItemEditSheet({ item, onClose, onSave, onDelete }) {
  return (
    <Sheet open={!!item} onClose={onClose} title="Edit item">
      {item && <EditForm key={item.id} item={item} onSave={onSave} onDelete={onDelete} onClose={onClose} />}
    </Sheet>
  )
}
