import webpush from 'web-push'
import { createClient } from '@supabase/supabase-js'
import { verifyAuth } from './lib/auth.js'
import { checkRateLimit } from './lib/rate-limit.js'

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

const ACTIONS = ['added', 'checked_off', 'removed']
const MAX_ITEM_NAME = 80
const MAX_ENDPOINT = 2000
// At most one notification an hour per phone.
const DEBOUNCE_MS = 60 * 60 * 1000

// Set up lazily: a missing VAPID var at import time used to throw on cold
// start and fail every call with an opaque 502.
let vapidReady = false
function ensureVapid() {
  if (vapidReady) return true
  if (!process.env.VITE_VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) return false
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || 'mailto:rob@elevatedroofingpartners.com',
    process.env.VITE_VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  )
  vapidReady = true
  return true
}

export async function handler(event) {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method not allowed' }
  }

  const authedUser = await verifyAuth(event)
  if (!authedUser) return { statusCode: 401, body: JSON.stringify({ error: 'Unauthorized' }) }

  try {
    const body = JSON.parse(event.body || '{}')
    const { household_id, action } = body
    const item_name = String(body.item_name || '').trim().slice(0, MAX_ITEM_NAME)

    if (!household_id || !ACTIONS.includes(action) || !item_name) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Missing required fields' }) }
    }

    // The sender is whoever holds the token, never a user id from the body.
    const changed_by_user_id = authedUser.id
    const { data: callerProfile } = await supabase
      .from('users')
      .select('household_id')
      .eq('id', changed_by_user_id)
      .single()

    if (callerProfile?.household_id !== household_id) {
      return { statusCode: 403, body: JSON.stringify({ error: 'Forbidden' }) }
    }

    const { allowed } = await checkRateLimit(changed_by_user_id, 'send-push', 300)
    if (!allowed) return { statusCode: 429, body: JSON.stringify({ error: 'Rate limit exceeded. Try again later.' }) }

    // Queue this change. The phones share one login, so the phone (its push
    // endpoint) says who made it, not the user.
    const from_endpoint = typeof body.from_endpoint === 'string' ? body.from_endpoint.slice(0, MAX_ENDPOINT) : null
    await supabase.from('grocery_notifications').insert({
      household_id,
      changed_by: changed_by_user_id,
      action,
      item_name,
      from_endpoint,
    })

    if (!ensureVapid()) {
      console.warn('send-push: VAPID keys are not set, nothing sent')
      return { statusCode: 200, body: JSON.stringify({ queued: true }) }
    }

    const { data: devices, error: devicesError } = await supabase
      .from('push_devices')
      .select('id, endpoint, subscription, last_notified_at')
      .eq('household_id', household_id)
    if (devicesError) console.error('send-push: could not read devices:', devicesError.message)

    const readAt = new Date().toISOString()
    // Read the queue once; each phone gets what the others did since it was
    // last told. Rows stay until they are a day old, because another phone may
    // still be waiting out its hour.
    const { data: pending } = await supabase
      .from('grocery_notifications')
      .select('id, action, item_name, from_endpoint, created_at')
      .eq('household_id', household_id)
      .order('created_at', { ascending: true })

    for (const device of devices ?? []) {
      if (device.endpoint === from_endpoint) continue
      const last = device.last_notified_at ? new Date(device.last_notified_at).getTime() : 0
      if (Date.now() - last < DEBOUNCE_MS) continue

      const news = (pending ?? []).filter(p => p.from_endpoint !== device.endpoint && new Date(p.created_at).getTime() > last)
      if (news.length === 0) continue

      try {
        await webpush.sendNotification(
          device.subscription,
          JSON.stringify({ title: 'Grocery List', body: summarize(news), icon: '/icon-192.png', url: '/grocery' })
        )
        await supabase
          .from('push_devices')
          .update({ last_notified_at: readAt })
          .eq('id', device.id)
      } catch (pushErr) {
        console.error(`Push failed for device ${device.id}:`, pushErr?.statusCode ?? pushErr?.message)
        // Gone for good: the app was removed or notifications were turned off.
        if (pushErr?.statusCode === 404 || pushErr?.statusCode === 410) {
          await supabase.from('push_devices').delete().eq('id', device.id)
        }
      }
    }

    // Nothing keeps a stale change worth summarising after a day.
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    await supabase.from('grocery_notifications').delete().eq('household_id', household_id).lt('created_at', dayAgo)

    return { statusCode: 200, body: JSON.stringify({ success: true }) }
  } catch (err) {
    console.error('Push notification error:', err)
    return { statusCode: 500, body: JSON.stringify({ error: 'Failed to process notification' }) }
  }
}

// "Added Milk and Eggs. Checked off Bread."
function summarize(changes) {
  const names = (action) => [...new Set(changes.filter(c => c.action === action).map(c => c.item_name))]
  return [['added', 'Added'], ['checked_off', 'Checked off'], ['removed', 'Removed']]
    .map(([action, verb]) => [verb, names(action)])
    .filter(([, list]) => list.length > 0)
    .map(([verb, list]) => `${verb} ${formatList(list)}.`)
    .join(' ')
}

function formatList(items) {
  if (items.length === 1) return items[0]
  if (items.length === 2) return `${items[0]} and ${items[1]}`
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`
}
