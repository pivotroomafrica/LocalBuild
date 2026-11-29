/*
 * Pivotroom service worker. It never caches pages, data or anything
 * signed-in (so nobody ever sees stale prices, slots or another session's
 * content). It does three things:
 *  - keeps the site's design files (CSS, scripts, fonts, icons) on the
 *    device, so a slow or dropped connection can't leave a page unstyled
 *    (these files never change: each build gives them new names);
 *  - shows the branded offline page when a page can't load;
 *  - shows push notifications, opening the right page when tapped.
 */
const OFFLINE_CACHE = "pivotroom-offline-v5";
const STATIC_CACHE = "pivotroom-static-v1";
const OFFLINE_URL = "/offline.html";
// Same-origin files that are safe to keep: they hold no personal data.
const STATIC_PATHS = ["/_next/static/", "/fonts/", "/icons/", "/brand/"];
const STATIC_LIMIT = 300;

const isStatic = (url) =>
  url.origin === self.location.origin && STATIC_PATHS.some((path) => url.pathname.startsWith(path));

/** Drop the oldest files once the store grows past STATIC_LIMIT (old builds). */
async function trimStatic() {
  const cache = await caches.open(STATIC_CACHE);
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - STATIC_LIMIT)).map((key) => cache.delete(key)));
}

async function fetchAndKeep(cache, request) {
  const response = await fetch(request);
  if (response.ok && response.type === "basic") {
    await cache.put(request, response.clone());
    trimStatic().catch(() => {});
  }
  return response;
}

/** Build files (/_next/static) never change: the stored copy is always
 * right. Fonts, icons and logos keep their names when redesigned, so the
 * stored copy is used at once and refreshed in the background. */
async function cacheFirst(request) {
  const cache = await caches.open(STATIC_CACHE);
  const hit = await cache.match(request);
  const immutable = new URL(request.url).pathname.startsWith("/_next/static/");
  if (hit) {
    if (!immutable) fetchAndKeep(cache, request).catch(() => {});
    return hit;
  }
  return fetchAndKeep(cache, request);
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(OFFLINE_CACHE)
      .then((cache) => cache.add(OFFLINE_URL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== OFFLINE_CACHE && key !== STATIC_CACHE).map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

// The page tells us which design files it uses, so they're kept from the
// very first visit (they were loaded before this worker took over).
self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type !== "cache-urls" || !Array.isArray(data.urls)) return;
  const urls = data.urls
    .map((href) => {
      try {
        return new URL(href, self.location.origin);
      } catch {
        return null;
      }
    })
    .filter((url) => url && isStatic(url));
  event.waitUntil(Promise.all(urls.map((url) => cacheFirst(new Request(url.href)).catch(() => null))));
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (isStatic(url)) {
    event.respondWith(cacheFirst(event.request));
    return;
  }
  // Full page loads: always from the network, the offline page if that fails.
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    fetch(event.request).catch(() =>
      caches.open(OFFLINE_CACHE).then((cache) => cache.match(OFFLINE_URL)),
    ),
  );
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }
  const title = data.title || "Pivotroom";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || "",
      icon: "/icons/icon-192.png",
      badge: "/icons/badge-96.png",
      tag: data.tag || undefined,
      renotify: Boolean(data.tag),
      silent: false,
      vibrate: [200, 100, 200],
      timestamp: Date.now(),
      data: { url: typeof data.url === "string" && data.url.startsWith("/") ? data.url : "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      for (const client of windows) {
        if (client.url.startsWith(self.location.origin) && "focus" in client) {
          client.navigate(url);
          return client.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
