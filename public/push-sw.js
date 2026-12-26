// Loaded into the generated service worker (workbox.importScripts in
// vite.config.js): shows a push from send-push and opens the list on a tap.
self.addEventListener('push', (event) => {
  let data = {}
  try { data = event.data ? event.data.json() : {} } catch { /* not JSON: show the default text */ }
  // Every push must show something, or iOS cancels the subscription.
  event.waitUntil(self.registration.showNotification(data.title || 'Grocery List', {
    body: data.body || 'The list changed',
    icon: data.icon || '/icon-192.png',
    tag: 'grocery-list',
    renotify: true,
    data: { url: data.url || '/grocery' },
  }))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = event.notification.data?.url || '/grocery'
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const open = windows[0]
    if (!open) return self.clients.openWindow(url)
    // navigate() refuses a page this worker does not control yet; focusing is enough.
    try { await open.navigate(url) } catch { /* keep the page it is on */ }
    return open.focus()
  })())
})
