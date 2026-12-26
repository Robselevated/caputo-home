import { describe, it, expect } from 'vitest'
import { isNetworkFailure } from './netError'

describe('isNetworkFailure', () => {
  it.each([
    [{ message: 'TypeError: Failed to fetch', code: '' }],
    [{ message: 'TypeError: Load failed', code: '' }],
    [{ message: 'AbortError: signal is aborted without reason', code: '' }],
    [{ message: 'Request timed out', __timeout: true }],
    [{ message: 'JWT expired', code: 'PGRST303' }],
    [new TypeError('Failed to fetch')],
  ])('is true when the request never got an answer: %o', (error) => {
    expect(isNetworkFailure(error)).toBe(true)
  })

  it.each([
    [null],
    ['No household'],
    [{ message: 'permission denied', code: '42501' }],
    [{ message: 'canceling statement: request timed out', code: '57014' }],
    [{ message: 'denied' }],
  ])('is false when the server said no: %o', (error) => {
    expect(isNetworkFailure(error)).toBe(false)
  })
})
