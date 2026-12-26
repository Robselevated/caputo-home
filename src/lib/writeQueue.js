import { queueWrite, getPendingCount } from './db'
import { isNetworkFailure } from './netError'
import { toastNotQueued } from './offlineToasts'

const isOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false

// Queue a change instead of sending it when the phone is offline, or when
// earlier changes are still waiting: a delete that overtook its own queued
// insert would bring the item back.
export async function shouldQueue() {
  return isOffline() || (await getPendingCount()) > 0
}

// Queue without trying the network first. The change stays on screen either
// way; `queued: false` means this phone could not store it.
export async function queueNow(...ops) {
  const results = []
  for (const op of ops) results.push(await queueWrite(op))
  const queued = results.every(Boolean)
  if (!queued) toastNotQueued()
  return { error: null, queued }
}

// After a failed request: true when the change is now safely waiting to sync,
// so the caller keeps it on screen. False means roll back and say so. The
// request may have reached the server before the connection died, so the write
// is marked `maybeSent` and its replay checks first where that matters.
export async function queueAfterFailure(error, ...ops) {
  if (!isNetworkFailure(error)) return false
  for (const op of ops) {
    if (!(await queueWrite({ ...op, maybeSent: true }))) return false
  }
  return true
}
