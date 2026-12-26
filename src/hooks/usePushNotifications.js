import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { authFetch } from '../lib/authFetch'

const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const outputArray = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

const pushSupported = typeof window !== 'undefined'
  && 'serviceWorker' in navigator
  && 'PushManager' in window
  && 'Notification' in window

// Set when someone turns nudges off on this phone, so opening the app does not
// sign the phone straight back up.
export const NUDGES_OFF_KEY = 'nudges:off'

function turnedOff() {
  try { return !!localStorage.getItem(NUDGES_OFF_KEY) } catch { return false }
}

function setTurnedOff(off) {
  try {
    if (off) localStorage.setItem(NUDGES_OFF_KEY, '1')
    else localStorage.removeItem(NUDGES_OFF_KEY)
  } catch { /* storage unavailable */ }
}

function getPermission() {
  try {
    return pushSupported ? Notification.permission : 'denied'
  } catch {
    return 'denied'
  }
}

// Both phones share one login, so a subscription belongs to the phone, not the
// account: one push_devices row per endpoint.
async function saveDevice(sub, userId, householdId) {
  const { error } = await supabase.from('push_devices').upsert({
    user_id: userId,
    household_id: householdId,
    endpoint: sub.endpoint,
    subscription: sub.toJSON(),
  }, { onConflict: 'endpoint' })
  return error ?? null
}

export function usePushNotifications(userId, householdId) {
  const [permission, setPermission] = useState(getPermission)
  const [subscribed, setSubscribed] = useState(false)

  // A phone that already said yes registers itself on open, so nobody has to
  // turn notifications on a second time.
  useEffect(() => {
    if (!pushSupported || !userId || !householdId || getPermission() !== 'granted' || turnedOff()) return
    subscribe()
  }, [userId, householdId]) // eslint-disable-line react-hooks/exhaustive-deps

  const requestPermission = async () => {
    if (!pushSupported) return false
    try {
      const result = await Notification.requestPermission()
      setPermission(result)
      if (result === 'granted') {
        setTurnedOff(false)
        return await subscribe()
      }
    } catch (err) {
      console.warn('Push permission request failed:', err)
    }
    return false
  }

  async function subscribe() {
    try {
      const reg = await navigator.serviceWorker.ready
      const existing = await reg.pushManager.getSubscription()
      const sub = existing ?? await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      })
      const error = await saveDevice(sub, userId, householdId)
      if (error) {
        console.error('Failed to save push subscription:', error.message)
        // A fresh one the server never heard of would only leak; an existing
        // one stays and is saved on the next open.
        if (!existing) { try { await sub.unsubscribe() } catch { /* already gone */ } }
        return false
      }
      setSubscribed(true)
      return true
    } catch (err) {
      console.error('Push subscription failed:', err)
      return false
    }
  }

  // Stops nudges on this phone only. Removing the server's row is what stops
  // them, so a failure there is reported and nothing is marked off.
  const turnOff = async () => {
    try {
      const reg = pushSupported ? await navigator.serviceWorker.getRegistration() : null
      const sub = await reg?.pushManager?.getSubscription()
      if (sub) {
        const { error } = await supabase.from('push_devices').delete().eq('endpoint', sub.endpoint)
        if (error) return false
        await sub.unsubscribe().catch(() => {})
      }
      setTurnedOff(true)
      setSubscribed(false)
      return true
    } catch (err) {
      console.warn('Turning push off failed:', err)
      return false
    }
  }

  const sendPushNotification = async (action, itemName) => {
    try {
      const reg = pushSupported ? await navigator.serviceWorker.getRegistration() : null
      const own = await reg?.pushManager?.getSubscription()
      await authFetch('/.netlify/functions/send-push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          household_id: householdId,
          action,
          item_name: itemName,
          from_endpoint: own?.endpoint ?? null,
        }),
      })
    } catch {
      // Non-critical, fail silently
    }
  }

  return { supported: pushSupported, permission, subscribed, requestPermission, turnOff, sendPushNotification }
}
