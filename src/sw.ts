/// <reference lib="webworker" />
import { precacheAndRoute, cleanupOutdatedCaches, createHandlerBoundToURL } from 'workbox-precaching';
import { registerRoute, NavigationRoute } from 'workbox-routing';
import { CacheFirst, StaleWhileRevalidate } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';
import { clientsClaim } from 'workbox-core';

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: (string | { url: string; revision: string | null })[] };

cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);
clientsClaim();

// App shell offline; /api is never answered from the SW (the app keeps its own labelled last-good copy).
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html'), { denylist: [/^\/api\//, /^\/privacy\.html$/, /^\/see(\/|$)/, /^\/(sitemap\.xml|robots\.txt)$/] }));
// Depth grids: available offline after first load.
registerRoute(({ url }) => url.pathname.startsWith('/bathy/'), new StaleWhileRevalidate({ cacheName: 'bathy', plugins: [new ExpirationPlugin({ maxEntries: 12 })] }));
// Lake outlines and OSM spots (static reference data): offline after first use.
registerRoute(({ url }) => url.pathname.startsWith('/meta/'), new StaleWhileRevalidate({ cacheName: 'meta', plugins: [new ExpirationPlugin({ maxEntries: 60 })] }));
// Map tiles visited before: available offline.
registerRoute(({ url }) => url.hostname === 'wmts.geo.admin.ch', new CacheFirst({ cacheName: 'map-tiles', plugins: [new ExpirationPlugin({ maxEntries: 1500, maxAgeSeconds: 60 * 60 * 24 * 60 })] }));

self.addEventListener('message', (e) => { if (e.data?.type === 'SKIP_WAITING') self.skipWaiting(); });
// New versions take over at once, so nobody keeps using an old copy.
self.addEventListener('install', () => { self.skipWaiting(); });

self.addEventListener('push', (e) => {
  let d: { title?: string; body?: string; tag?: string; url?: string } = {};
  try { d = e.data?.json() ?? {}; } catch { d = { body: e.data?.text() }; }
  e.waitUntil(self.registration.showNotification(d.title ?? 'Bisszyt', { body: d.body ?? '', tag: d.tag, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png', data: { url: d.url && d.url.startsWith('/') ? d.url : '/' } }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const url = (e.notification.data as { url?: string } | null)?.url ?? '/';
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const w = all[0] as WindowClient | undefined;
    if (w) { if (url !== '/') w.postMessage({ type: 'open', url }); return w.focus(); }
    return self.clients.openWindow(url);
  })());
});
