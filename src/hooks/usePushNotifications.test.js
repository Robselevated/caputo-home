import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'

vi.mock('../lib/supabase', async () => {
  const { createFakeSupabase } = await import('../test/fakeSupabase')
  return { supabase: createFakeSupabase() }
})
vi.mock('../lib/authFetch', () => ({ authFetch: vi.fn() }))

const sub = { endpoint: 'https://push.example/1', toJSON: () => ({}), unsubscribe: vi.fn(async () => true) }
let supabase, usePushNotifications, NUDGES_OFF_KEY

// The module reads browser support when it loads, so the browser is set up first.
beforeEach(async () => {
  vi.resetModules()
  vi.clearAllMocks()
  localStorage.clear()
  const reg = { pushManager: { getSubscription: vi.fn(async () => sub), subscribe: vi.fn(async () => sub) } }
  vi.stubGlobal('PushManager', class {})
  vi.stubGlobal('Notification', { permission: 'granted', requestPermission: vi.fn(async () => 'granted') })
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { ready: Promise.resolve(reg), getRegistration: async () => reg } })
  ;({ supabase } = await import('../lib/supabase'))
  supabase.reset()
  ;({ usePushNotifications, NUDGES_OFF_KEY } = await import('./usePushNotifications'))
})
afterEach(() => {
  vi.unstubAllGlobals()
  delete navigator.serviceWorker
})

const saves = () => supabase.callsFor('push_devices', 'upsert')

describe('usePushNotifications', () => {
  it('turning nudges off removes this phone and keeps it off on the next open', async () => {
    const first = renderHook(() => usePushNotifications('u1', 'hh'))
    await waitFor(() => expect(first.result.current.subscribed).toBe(true))
    await act(async () => { expect(await first.result.current.turnOff()).toBe(true) })
    const gone = supabase.callsFor('push_devices', 'delete')
    expect(gone[0].chain).toEqual(expect.arrayContaining([['eq', 'endpoint', sub.endpoint]]))
    expect(sub.unsubscribe).toHaveBeenCalled()
    expect(first.result.current.subscribed).toBe(false)
    first.unmount()

    renderHook(() => usePushNotifications('u1', 'hh'))
    await act(async () => {})
    expect(saves()).toHaveLength(1)
  })

  it('turning them back on registers the phone again', async () => {
    localStorage.setItem(NUDGES_OFF_KEY, '1')
    const { result } = renderHook(() => usePushNotifications('u1', 'hh'))
    await act(async () => { expect(await result.current.requestPermission()).toBe(true) })
    expect(saves()).toHaveLength(1)
    expect(localStorage.getItem(NUDGES_OFF_KEY)).toBeNull()
  })

  it('stays on when the server could not be told', async () => {
    const { result } = renderHook(() => usePushNotifications('u1', 'hh'))
    await waitFor(() => expect(result.current.subscribed).toBe(true))
    supabase.setResult('push_devices', 'delete', { data: null, error: { message: 'offline' } })
    await act(async () => { expect(await result.current.turnOff()).toBe(false) })
    expect(result.current.subscribed).toBe(true)
    expect(localStorage.getItem(NUDGES_OFF_KEY)).toBeNull()
  })
})
