import { describe, it, expect, vi } from 'vitest'
import { makeTimeoutFetch, holdSignedOutRequests } from './timeoutFetch'

describe('makeTimeoutFetch', () => {
  it('aborts the underlying fetch once the timeout elapses', async () => {
    let seenSignal
    const fetchImpl = vi.fn((input, init) => {
      seenSignal = init.signal
      return new Promise((_, reject) => {
        init.signal.addEventListener('abort', () =>
          reject(new DOMException('aborted', 'AbortError'))
        )
      })
    })
    const tf = makeTimeoutFetch(20, fetchImpl)
    await expect(tf('/auth/v1/token')).rejects.toThrow()
    expect(seenSignal.aborted).toBe(true)
  })

  it('resolves normally when the fetch beats the timeout', async () => {
    const fetchImpl = vi.fn(() => Promise.resolve('ok'))
    const tf = makeTimeoutFetch(1000, fetchImpl)
    await expect(tf('/rest/v1/users')).resolves.toBe('ok')
  })

  it('passes a caller-provided signal straight through (no double-abort)', () => {
    const fetchImpl = vi.fn(() => Promise.resolve('ok'))
    const ctrl = new AbortController()
    const tf = makeTimeoutFetch(20, fetchImpl)
    tf('/x', { signal: ctrl.signal })
    expect(fetchImpl).toHaveBeenCalledWith('/x', { signal: ctrl.signal })
  })

  it('does NOT bound storage object transfers (no injected signal)', () => {
    const fetchImpl = vi.fn(() => Promise.resolve('ok'))
    const tf = makeTimeoutFetch(20, fetchImpl)
    tf('https://x.supabase.co/storage/v1/object/photos/a.jpg', { method: 'POST' })
    expect(fetchImpl).toHaveBeenCalledWith(
      'https://x.supabase.co/storage/v1/object/photos/a.jpg',
      { method: 'POST' }
    )
    // no AbortController signal was injected
    expect(fetchImpl.mock.calls[0][1].signal).toBeUndefined()
  })

  it('still bounds auth + rest requests (injects a signal)', () => {
    const fetchImpl = vi.fn(() => Promise.resolve('ok'))
    const tf = makeTimeoutFetch(20, fetchImpl)
    tf('https://x.supabase.co/auth/v1/token', { method: 'POST' })
    expect(fetchImpl.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal)
  })
})

describe('holdSignedOutRequests', () => {
  const setup = (hasSession) => {
    const inner = vi.fn(async () => 'sent')
    return { inner, held: holdSignedOutRequests(inner, { anonKey: 'anon', hasSession: () => hasSession }) }
  }
  const anon = { headers: new Headers({ Authorization: 'Bearer anon' }) }

  it('fails data requests like a dead connection while a stored session waits to refresh', async () => {
    const { inner, held } = setup(true)
    await expect(held('https://x.supabase.co/rest/v1/grocery_items', anon)).rejects.toThrow(/Failed to fetch/)
    expect(inner).not.toHaveBeenCalled()
  })

  it('lets everything else through', async () => {
    const { held } = setup(true)
    expect(await held('https://x.supabase.co/rest/v1/grocery_items', { headers: { Authorization: 'Bearer user-token' } })).toBe('sent')
    expect(await held('https://x.supabase.co/auth/v1/token', anon)).toBe('sent')
    expect(await setup(false).held('https://x.supabase.co/rest/v1/grocery_items', anon)).toBe('sent')
  })
})
