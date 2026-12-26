// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'

// A chainable Supabase stand-in: every call is recorded, and each table
// answers with whatever the test put in `tables`.
const calls = []
const tables = {}
const chain = (table) => {
  const rec = { table, ops: [] }
  calls.push(rec)
  const proxy = new Proxy({}, {
    get(_, op) {
      if (op === 'then') {
        const res = typeof tables[table] === 'function' ? tables[table](rec) : (tables[table] ?? { data: null, error: null })
        return (ok, bad) => Promise.resolve(res).then(ok, bad)
      }
      return (...args) => { rec.ops.push([op, ...args]); return proxy }
    },
  })
  return proxy
}
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ from: (t) => chain(t) }) }))
vi.mock('web-push', () => ({ default: { setVapidDetails: vi.fn(), sendNotification: vi.fn(async () => ({})) } }))
vi.mock('./auth.js', () => ({ verifyAuth: vi.fn(async () => ({ id: 'rob', household_id: 'hh' })) }))
vi.mock('./rate-limit.js', () => ({ checkRateLimit: vi.fn(async () => ({ allowed: true })) }))

const webpush = (await import('web-push')).default
const { checkRateLimit } = await import('./rate-limit.js')
process.env.VITE_VAPID_PUBLIC_KEY = 'pub'
process.env.VAPID_PRIVATE_KEY = 'priv'
const { handler } = await import('../send-push.js')

const post = (body) => handler({ httpMethod: 'POST', headers: { authorization: 'Bearer t' }, body: JSON.stringify(body) })
const opsOf = (table, op) => calls.filter(c => c.table === table && c.ops.some(([o]) => o === op))

const device = (endpoint, last_notified_at = null) => ({ id: endpoint, endpoint, subscription: { endpoint }, last_notified_at })
const change = (action, item_name, from_endpoint, ago = 0) => ({ id: item_name, action, item_name, from_endpoint, created_at: new Date(Date.now() - ago).toISOString() })
const added = (extra) => post({ household_id: 'hh', action: 'added', item_name: 'Milk', from_endpoint: 'robs-phone', ...extra })
const sentTo = () => webpush.sendNotification.mock.calls.map(([sub]) => sub.endpoint)

beforeEach(() => {
  calls.length = 0
  for (const k of Object.keys(tables)) delete tables[k]
  vi.clearAllMocks()
  tables.users = (rec) => {
    if (rec.ops.some(([o]) => o === 'single') && rec.ops.some(([o, c]) => o === 'select' && c === 'household_id')) return { data: { household_id: 'hh' } }
    return { data: null, error: null }
  }
  tables.grocery_notifications = (rec) => (rec.ops.some(([o]) => o === 'order') ? { data: [change('added', 'Milk', 'robs-phone')] } : { data: null, error: null })
  tables.push_devices = (rec) => (rec.ops.some(([o]) => o === 'select') ? { data: [device('robs-phone'), device('cheys-phone')] } : { data: null, error: null })
})

describe('send-push', () => {
  it('rejects an unknown action and an empty item name', async () => {
    expect((await post({ household_id: 'hh', action: 'hacked', item_name: 'x' })).statusCode).toBe(400)
    expect((await post({ household_id: 'hh', action: 'added', item_name: '   ' })).statusCode).toBe(400)
  })

  it('refuses a household that is not the caller\'s', async () => {
    expect((await post({ household_id: 'other', action: 'added', item_name: 'Milk' })).statusCode).toBe(403)
  })

  it('records the sender from the token, not the body, and caps the item name', async () => {
    await post({ household_id: 'hh', changed_by_user_id: 'someone-else', action: 'added', item_name: 'M'.repeat(200) })
    const insert = opsOf('grocery_notifications', 'insert')[0].ops.find(([o]) => o === 'insert')[1]
    expect(insert.changed_by).toBe('rob')
    expect(insert.item_name).toHaveLength(80)
  })

  it('stops at the rate limit', async () => {
    checkRateLimit.mockResolvedValueOnce({ allowed: false })
    expect((await post({ household_id: 'hh', action: 'added', item_name: 'Milk' })).statusCode).toBe(429)
  })

  it('tells the other phone on the same login, never the one that made the change', async () => {
    expect((await added()).statusCode).toBe(200)
    expect(sentTo()).toEqual(['cheys-phone'])
    expect(JSON.parse(webpush.sendNotification.mock.calls[0][1]).body).toBe('Added Milk.')
  })

  it('sums up only what others did since the phone was last told', async () => {
    const hour = 60 * 60 * 1000
    tables.push_devices = (rec) => (rec.ops.some(([o]) => o === 'select') ? { data: [device('cheys-phone', new Date(Date.now() - 2 * hour).toISOString())] } : {})
    tables.grocery_notifications = (rec) => (rec.ops.some(([o]) => o === 'order')
      ? { data: [change('added', 'Old news', 'robs-phone', 3 * hour), change('added', 'Her own', 'cheys-phone'), change('added', 'Milk', 'robs-phone'), change('added', 'Eggs', 'robs-phone'), change('checked_off', 'Bread', 'robs-phone')] }
      : {})
    await added()
    expect(JSON.parse(webpush.sendNotification.mock.calls[0][1]).body).toBe('Added Milk and Eggs. Checked off Bread.')
  })

  it('waits an hour between notifications', async () => {
    tables.push_devices = () => ({ data: [device('cheys-phone', new Date(Date.now() - 60 * 1000).toISOString())] })
    await added()
    expect(webpush.sendNotification).not.toHaveBeenCalled()
  })

  it.each([404, 410])('forgets a phone whose subscription is gone (%s)', async (statusCode) => {
    webpush.sendNotification.mockRejectedValueOnce(Object.assign(new Error('gone'), { statusCode }))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await added()
    expect(opsOf('push_devices', 'delete')[0].ops).toContainEqual(['eq', 'id', 'cheys-phone'])
  })
})
