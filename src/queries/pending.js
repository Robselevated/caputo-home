import { getPendingWrites } from '../lib/db'
import { normalizeName } from '../lib/normalizeName'
import { fetchGroceryItems, fetchInventory } from './fetchers'

const addedQty = (data) => data.qty || 1

// A kitchen add whose response was lost may already be on the server. It is
// when the row holds exactly what this phone expected the add to leave.
export function mergeAlreadyApplied(write, row) {
  return !!write.maybeSent && !!row && Number(row.qty) === Number(write.before ?? 0) + addedQty(write.data)
}

export function applyPendingGrocery(rows, writes) {
  let out = rows
  for (const w of writes) {
    if (w.type === 'insert') {
      if (!out.some(r => r.id === w.data.id)) out = [...out, { created_at: new Date(w.timestamp || Date.now()).toISOString(), ...w.data }]
    } else if (w.type === 'update') {
      out = out.map(r => (r.id === w.itemId ? { ...r, ...w.changes } : r))
    } else if (w.type === 'delete') {
      out = out.filter(r => r.id !== w.itemId)
    } else if (w.type === 'check') {
      out = out.filter(r => r.id !== w.item.id)
    } else if (w.type === 'reorder') {
      const position = new Map(w.orderedIds.map((id, i) => [id, i]))
      out = out.map(r => (position.has(r.id) ? { ...r, sort_order: position.get(r.id) } : r))
    }
  }
  return out === rows ? rows : [...out].sort((a, b) =>
    (a.sort_order ?? 0) - (b.sort_order ?? 0) || String(a.created_at ?? '').localeCompare(String(b.created_at ?? '')))
}

export function applyPendingInventory(rows, writes) {
  let out = rows
  for (const w of writes) {
    if (w.type === 'inventory_merge' || w.type === 'inventory_add') {
      const k = normalizeName(w.data.name)
      const row = out.find(r => r.location === w.data.location && normalizeName(r.name) === k)
      if (mergeAlreadyApplied(w, row)) continue
      out = row
        ? out.map(r => (r.id === row.id ? { ...r, qty: (r.qty || 0) + addedQty(w.data) } : r))
        : [...out, { ...w.data, id: w.tempId ?? `pending-${w.id}`, created_at: new Date(w.timestamp || Date.now()).toISOString() }]
    } else if (w.type === 'inventory_update') {
      out = out.map(r => (r.id === w.itemId ? { ...r, ...w.changes } : r))
    } else if (w.type === 'inventory_delete') {
      out = out.filter(r => r.id !== w.itemId)
    }
  }
  return out
}

// The server's list with this phone's unsynced changes laid over it, so a
// refetch that gets through before the queue does cannot make them vanish.
export async function fetchGroceryWithPending(client, householdId) {
  const rows = await fetchGroceryItems(client, householdId)
  return applyPendingGrocery(rows ?? [], await getPendingWrites())
}

export async function fetchInventoryWithPending(client, householdId) {
  const rows = await fetchInventory(client, householdId)
  return applyPendingInventory(rows ?? [], await getPendingWrites())
}
