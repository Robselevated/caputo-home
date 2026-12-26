import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'

vi.mock('../lib/supabase', async () => {
  const { createFakeSupabase } = await import('../test/fakeSupabase')
  return { supabase: createFakeSupabase() }
})
vi.mock('../lib/db', () => ({
  queueWrite: vi.fn(async () => true),
  getPendingCount: vi.fn(async () => 0),
  getPendingWrites: vi.fn(async () => []),
}))

vi.mock('../lib/offlineToasts', () => ({ toastNotQueued: vi.fn(), toastWriteDropped: vi.fn() }))
vi.mock('../components/ui/Toast', () => ({ toast: Object.assign(vi.fn(() => 1), { dismiss: vi.fn() }) }))

import { supabase } from '../lib/supabase'
import { queueWrite } from '../lib/db'
import { toastNotQueued } from '../lib/offlineToasts'
import { toast } from '../components/ui/Toast'
import { useGroceryList } from './useGroceryList'
import { createWrapper } from '../test/queryWrapper'

const milk = { id: 'g1', household_id: 'hh', name: 'Milk', qty: 1, unit: 'gallon', store: 'Costco', notes: null, checked: false, sort_order: 0 }

function setOnline(value) {
  Object.defineProperty(window.navigator, 'onLine', { value, configurable: true })
}

async function renderLoaded(existing) {
  const { wrapper, qc } = existing ?? createWrapper()
  const hook = renderHook(() => useGroceryList('hh'), { wrapper })
  await waitFor(() => expect(hook.result.current.loading).toBe(false))
  return { ...hook, qc, wrapper }
}

beforeEach(() => {
  supabase.reset()
  vi.clearAllMocks()
  setOnline(true)
  supabase.setResult('grocery_items', 'select', { data: [milk], error: null })
})

describe('useGroceryList.checkItem', () => {
  it('online: one RPC call, no direct table writes', async () => {
    supabase.setResult('rpc', 'check_off_grocery_item', { data: { status: 'ok' }, error: null })
    const { result } = await renderLoaded()
    await act(async () => { await result.current.checkItem(milk, 'u1') })
    expect(supabase.rpc).toHaveBeenCalledTimes(1)
    expect(supabase.rpc).toHaveBeenCalledWith('check_off_grocery_item', expect.objectContaining({
      p_item_id: 'g1', p_location: 'fridge', p_category: 'Dairy',
    }))
    expect(supabase.callsFor('recently_bought')).toHaveLength(0)
    expect(supabase.callsFor('inventory_items')).toHaveLength(0)
    expect(supabase.callsFor('grocery_items', 'delete')).toHaveLength(0)
  })

  it('offline: queues ONE check entry that carries the kitchen destination (no separate inventory_add)', async () => {
    const { result } = await renderLoaded()
    setOnline(false)
    await act(async () => { await result.current.checkItem(milk, 'u1') })
    expect(result.current.items).toHaveLength(0)
    expect(queueWrite).toHaveBeenCalledTimes(1)
    expect(queueWrite).toHaveBeenCalledWith(expect.objectContaining({
      type: 'check',
      item: expect.objectContaining({ id: 'g1' }),
      householdId: 'hh',
      userId: 'u1',
      location: 'fridge',
      category: 'Dairy',
      unit: 'gallon',
    }))
  })

  // A failed check-off used to put the row back exactly as tapped: checked, but
  // no longer pending, so the next tap unchecked it instead of trying again and
  // the only sign of failure was a 4s toast. The row comes back unchecked (a tap
  // retries) and the toast offers Retry.
  it('a failed check-off puts the row back unchecked and the toast offers Retry', async () => {
    supabase.setResult('rpc', 'check_off_grocery_item', { data: null, error: { code: '42501', message: 'denied' } })
    const { result } = await renderLoaded()
    const tapped = { ...milk, checked: true, checked_at: '2026-11-01T00:10:00Z' }
    await act(async () => { result.current.markChecked('g1') })
    await act(async () => { await result.current.checkItem(tapped, 'u1') })
    expect(result.current.items).toHaveLength(1)
    expect(result.current.items[0]).toMatchObject({ id: 'g1', checked: false, checked_at: null })
    const call = toast.mock.calls.find(([arg]) => /Couldn't check off Milk/.test(arg.message))
    expect(call).toBeTruthy()
    expect(call[0].tone).toBe('error')
    expect(call[0].action?.label).toBe('Retry')

    supabase.setResult('rpc', 'check_off_grocery_item', { data: { status: 'ok' }, error: null })
    await act(async () => { await call[0].action.onClick() })
    expect(supabase.rpc).toHaveBeenCalledTimes(2)
    expect(result.current.items).toHaveLength(0)
  })

  it('fetches the list without the unused users joins', async () => {
    await renderLoaded()
    const sel = supabase.callsFor('grocery_items', 'select')[0]
    expect(sel.chain.find(([m]) => m === 'select')[1]).not.toContain('users')
  })
})

describe('useGroceryList shared cache + optimistic writes', () => {
  it('remounting within staleTime shows the list at once with no refetch', async () => {
    const first = await renderLoaded()
    first.unmount()
    const { result } = renderHook(() => useGroceryList('hh'), { wrapper: first.wrapper })
    expect(result.current.loading).toBe(false)
    expect(result.current.items).toHaveLength(1)
    await new Promise(r => setTimeout(r, 20))
    expect(supabase.callsFor('grocery_items', 'select')).toHaveLength(1)
  })

  it('addItem shows the row immediately (optimistic) and sends a client-generated id', async () => {
    let resolveInsert
    supabase.setResult('grocery_items', 'insert', () => new Promise(r => { resolveInsert = r }))
    const { result } = await renderLoaded()
    let promise
    await act(async () => { promise = result.current.addItem({ name: 'Eggs', qty: 12, store: 'Costco', userId: 'u1' }); await new Promise(r => setTimeout(r, 0)) })
    expect(result.current.items.map(i => i.name)).toContain('Eggs')
    const ins = supabase.callsFor('grocery_items', 'insert')[0]
    const sent = ins.chain.find(([m]) => m === 'insert')[1]
    expect(sent.id).toMatch(/^[0-9a-f-]{36}$/)
    await act(async () => { resolveInsert({ data: { ...sent }, error: null }); await promise })
    expect(result.current.items.filter(i => i.name === 'Eggs')).toHaveLength(1)
  })

  it('updateItem is optimistic and rolls back with a toast when the server rejects it', async () => {
    supabase.setResult('grocery_items', 'update', { data: null, error: { message: 'nope' } })
    const { result } = await renderLoaded()
    await act(async () => { await result.current.updateItem('g1', { qty: 3 }, 'u1') })
    expect(result.current.items[0].qty).toBe(1)
  })

  it('does not open its own realtime channel', async () => {
    await renderLoaded()
    expect(supabase.channel).not.toHaveBeenCalled()
  })
})

describe('useGroceryList rollback is row-level (never a stale snapshot)', () => {
  it('clearChecked with ONE failing check-off restores only that item; the others stay gone', async () => {
    const milk2 = { ...milk, id: 'g1', name: 'Milk', checked: true }
    const eggs = { ...milk, id: 'g2', name: 'Eggs', checked: true }
    const bread = { ...milk, id: 'g3', name: 'Bread', checked: true }
    supabase.setResult('grocery_items', 'select', { data: [milk2, eggs, bread], error: null })
    supabase.setResult('rpc', 'check_off_grocery_item', (args) =>
      args.p_item_id === 'g2'
        ? { data: null, error: { code: '42501', message: 'denied' } }
        : { data: { status: 'ok' }, error: null })
    const { result } = await renderLoaded()
    await act(async () => { await result.current.clearChecked('u1') })
    expect(result.current.items.map(i => i.id)).toEqual(['g2'])
  })

  it('two quick adds that both fail each roll back only their own row', async () => {
    supabase.setResult('grocery_items', 'insert', { data: null, error: { message: 'no' } })
    const { result } = await renderLoaded()
    await act(async () => {
      await Promise.all([
        result.current.addItem({ name: 'A', userId: 'u1' }),
        result.current.addItem({ name: 'B', userId: 'u1' }),
      ])
    })
    expect(result.current.items.map(i => i.name)).toEqual(['Milk'])
  })

  it('a failed check-off during a pending delete restores just the checked row', async () => {
    const eggs = { ...milk, id: 'g2', name: 'Eggs' }
    supabase.setResult('grocery_items', 'select', { data: [milk, eggs], error: null })
    let resolveDelete
    supabase.setResult('grocery_items', 'delete', () => new Promise(r => { resolveDelete = r }))
    supabase.setResult('rpc', 'check_off_grocery_item', { data: null, error: { code: '42501', message: 'denied' } })
    const { result } = await renderLoaded()
    let del
    await act(async () => { del = result.current.deleteItem('g2'); await new Promise(r => setTimeout(r, 0)) })
    await act(async () => { await result.current.checkItem(milk, 'u1') })
    expect(result.current.items.map(i => i.id)).toEqual(['g1'])
    await act(async () => { resolveDelete({ data: [{ id: 'g2' }], error: null }); await del })
    expect(result.current.items.map(i => i.id)).toEqual(['g1'])
  })
})

describe('useGroceryList offline without IndexedDB', () => {
  it('reports queued:false and warns when the write could not be queued', async () => {
    const { result } = await renderLoaded()
    setOnline(false)
    queueWrite.mockResolvedValueOnce(false)
    let res
    await act(async () => { res = await result.current.deleteItem('g1') })
    expect(res).toEqual({ error: null, queued: false })
    expect(toastNotQueued).toHaveBeenCalledTimes(1)
  })

  it('reports queued:true without a warning when the write was queued', async () => {
    const { result } = await renderLoaded()
    setOnline(false)
    let res
    await act(async () => { res = await result.current.deleteItem('g1') })
    expect(res).toEqual({ error: null, queued: true })
    expect(toastNotQueued).not.toHaveBeenCalled()
  })
})

describe('useGroceryList when the phone says online but nothing gets through', () => {
  const dead = { data: null, error: { message: 'TypeError: Load failed', code: '' } }

  it.each([
    ['add', 'grocery_items', 'insert', (r) => r.addItem({ name: 'Bread', userId: 'u1' }), 'insert', ['Milk', 'Bread']],
    ['edit', 'grocery_items', 'update', (r) => r.updateItem('g1', { qty: 9 }, 'u1'), 'update', ['Milk']],
    ['delete', 'grocery_items', 'delete', (r) => r.deleteItem('g1'), 'delete', []],
    ['check-off', 'rpc', 'check_off_grocery_item', (r) => r.checkItem(milk, 'u1'), 'check', []],
  ])('keeps the %s on screen and queues it, with no error', async (_, table, verb, act_, type, names) => {
    supabase.setResult(table, verb, dead)
    const { result } = await renderLoaded()
    let res
    await act(async () => { res = await act_(result.current) })
    expect(res).toMatchObject({ error: null, queued: true })
    expect(queueWrite).toHaveBeenCalledWith(expect.objectContaining({ type, maybeSent: true }))
    expect(result.current.items.map(i => i.name)).toEqual(names)
    expect(toast).not.toHaveBeenCalled()
  })

  it('lines up behind changes that are still waiting, so nothing overtakes them', async () => {
    const { getPendingCount } = await import('../lib/db')
    const { result } = await renderLoaded()
    getPendingCount.mockResolvedValueOnce(1)
    await act(async () => { await result.current.deleteItem('g1') })
    expect(queueWrite).toHaveBeenCalledWith({ type: 'delete', itemId: 'g1' })
    expect(supabase.callsFor('grocery_items', 'delete')).toHaveLength(0)
  })
})
