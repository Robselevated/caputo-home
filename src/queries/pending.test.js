import { describe, it, expect } from 'vitest'
import { applyPendingGrocery, applyPendingInventory, mergeAlreadyApplied } from './pending'

const milk = { id: 'g1', name: 'Milk', qty: 1, sort_order: 1 }
const rice = { id: 'a', name: 'Rice', location: 'pantry', qty: 1 }
const add = { id: 7, type: 'inventory_merge', data: { name: ' rice', location: 'pantry', qty: 2 }, before: 1, tempId: 'a' }

describe('applyPendingGrocery', () => {
  it('replays unsynced adds, edits, deletes and check-offs over the server list', () => {
    const bread = { id: 'g2', name: 'Bread', sort_order: 0 }
    const eggs = { id: 'g3', name: 'Eggs', sort_order: 3 }
    const out = applyPendingGrocery([milk, eggs], [
      { type: 'insert', data: bread },
      { type: 'update', itemId: 'g1', changes: { qty: 4 } },
      { type: 'check', item: { id: 'g3' } },
    ])
    expect(out.map(r => [r.name, r.qty])).toEqual([['Bread', undefined], ['Milk', 4]])
    expect(applyPendingGrocery([milk], [{ type: 'delete', itemId: 'g1' }])).toEqual([])
  })
  it('does not show an add twice once the server has it', () => {
    expect(applyPendingGrocery([milk], [{ type: 'insert', data: milk }])).toHaveLength(1)
  })
})

describe('applyPendingInventory', () => {
  it('adds a waiting quantity to the row it will merge into', () => {
    expect(applyPendingInventory([rice], [add])[0].qty).toBe(3)
  })
  it('leaves the row alone when the lost request had landed', () => {
    const landed = { ...rice, qty: 3 }
    expect(mergeAlreadyApplied({ ...add, maybeSent: true }, landed)).toBe(true)
    expect(applyPendingInventory([landed], [{ ...add, maybeSent: true }])[0].qty).toBe(3)
  })
  it('shows a new item under its temporary id', () => {
    expect(applyPendingInventory([], [{ ...add, before: null, tempId: 't' }])).toMatchObject([{ id: 't', qty: 2 }])
  })
})
