// Retire the previous web player on the next online visit. Keep local practice data intact.
self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', (event) => {
  event.waitUntil(self.registration.unregister())
})
