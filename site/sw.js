// KILL SWITCH (2026-12-28): previous service workers (v2/v3) trapped installed
// phones on a stale shell pointing at deleted hashed bundles (blank/stuck boot).
// This worker unregisters itself, purges every cache, and reloads open clients
// once onto a cache-busted URL. The page no longer registers any service
// worker, so this cannot loop. Do not add fetch caching back without a
// tested upgrade path from this state.
self.addEventListener('install', (e) => { e.waitUntil(self.skipWaiting()); });
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    } catch (err) { /* caches unavailable: still unregister */ }
    try { await self.registration.unregister(); } catch (err) { /* noop */ }
    const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    await Promise.all(clients.map((client) => {
      try {
        const url = new URL(client.url);
        if (url.searchParams.has('fresh')) return Promise.resolve();
        url.searchParams.set('fresh', Date.now().toString(36));
        return client.navigate(url.href).catch(() => {});
      } catch (err) { return Promise.resolve(); }
    }));
  })());
});
// No fetch handler: every request goes straight to the network.
