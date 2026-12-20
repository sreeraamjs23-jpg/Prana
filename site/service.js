// The service worker has only the app directory in scope. Keep versions in sync.
const prefix = 'breathloom-' + self.registration.scope + '-'
const cacheName = prefix + '__VERSION__'
const files = __FILES__
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) => cache.addAll(files.map((file) => new Request(file, { cache: 'reload' })))),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key)
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return
  event.respondWith(
    caches
      .open(cacheName)
      .then(async (cache) => (await cache.match(req, { ignoreSearch: true })) || fetch(req)),
  )
})
