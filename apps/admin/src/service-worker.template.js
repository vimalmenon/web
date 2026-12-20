/* eslint-disable no-undef */
/*
 * Service worker source for the admin PWA.
 *
 * This file is a template: vite.config.ts injects the build version and the
 * precache manifest into the two placeholder constants below and emits the
 * result as /sw.js. Do not reference it directly at runtime.
 *
 * Behaviour:
 *  - install: precache the whole build (shell + every content-hashed chunk)
 *    so the app paints offline, not just the offline.html card.
 *  - navigation: network-first with a timeout, so a fresh deploy is always
 *    picked up when online, and the cached shell answers when offline.
 *  - /assets/, /icons/, /avatars/: cache-first (content-hashed / immutable).
 *  - Cross-origin (Hestia API, Cognito): never intercepted, always live.
 */

const BUILD_VERSION = __BUILD_VERSION__;
const PRECACHE_URLS = __PRECACHE_MANIFEST__;

const CACHE_NAME = `admin-shell-${BUILD_VERSION}`;
const HEALTH_CACHE = 'admin-health-v1';
const HEALTH_PATH_SUFFIX = '/api/v1/self-health';
const SHELL_URL = '/index.html';
const OFFLINE_URL = '/offline.html';
// A navigation that has not answered by then is treated as offline so the
// cached shell is shown instead of a frozen tab.
const NAVIGATION_TIMEOUT_MS = 4000;
const CACHE_FIRST_PREFIXES = ['/assets/', '/icons/', '/avatars/'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        cache.addAll(PRECACHE_URLS.map((url) => new Request(url, { cache: 'reload' })))
      )
  );
  // The page prompts the user to reload (useServiceWorkerUpdate) so a tab is
  // never left running an older build than the one now controlling it.
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames
            .filter((cacheName) => cacheName !== CACHE_NAME && cacheName !== HEALTH_CACHE)
            .map((cacheName) => caches.delete(cacheName))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  if (request.method !== 'GET') {
    return;
  }

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) {
    // Hestia API, Cognito and anything else off-origin stays network-only.
    return;
  }

  if (url.pathname.endsWith(HEALTH_PATH_SUFFIX)) {
    event.respondWith(networkFirstWithHealthCache(request));
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstShell(request));
    return;
  }

  if (CACHE_FIRST_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) {
    event.respondWith(cacheFirst(request));
  }
});

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

function isSameOrigin(response) {
  try {
    // An SSO redirect lands on another origin; that page must never overwrite
    // the cached app shell.
    return new URL(response.url).origin === self.location.origin;
  } catch {
    return false;
  }
}

async function networkFirstShell(request) {
  const cache = await caches.open(CACHE_NAME);

  try {
    const response = await withTimeout(fetch(request), NAVIGATION_TIMEOUT_MS);

    if (response && response.ok) {
      if (isSameOrigin(response)) {
        // Keep the offline copy in step with the deployed build.
        cache.put(SHELL_URL, response.clone());
      }
      return response;
    }

    // A server error (5xx) falls back to the shell that last worked.
    const cachedShell = await cache.match(SHELL_URL);
    return cachedShell || response;
  } catch {
    const cachedShell = await cache.match(SHELL_URL);
    if (cachedShell) {
      return cachedShell;
    }

    const offline = await caches.match(OFFLINE_URL);
    return offline || Response.error();
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);

  if (cached) {
    return cached;
  }

  const response = await fetch(request);

  if (response && response.ok) {
    const cache = await caches.open(CACHE_NAME);
    cache.put(request, response.clone());
  }

  return response;
}

function networkFirstWithHealthCache(request) {
  return fetch(request)
    .then((response) => {
      if (response.ok) {
        const responseToCache = response.clone();
        return caches
          .open(HEALTH_CACHE)
          .then((cache) => cache.put(request, responseToCache).then(() => response));
      }

      return caches.match(request).then((cachedResponse) => cachedResponse || response);
    })
    .catch(() =>
      caches.match(request).then((cachedResponse) => cachedResponse || Response.error())
    );
}

self.addEventListener('push', (event) => {
  event.waitUntil(
    (async () => {
      let title = 'Complete Automate';
      let body = 'New notification';
      let url = '/';

      if (event.data) {
        try {
          const payload = event.data.json();
          title = payload.title || title;
          body = payload.body || body;
          url = payload.url || url;
        } catch {
          body = await event.data.text();
        }
      }

      return self.registration.showNotification(title, {
        body,
        icon: '/icons/icon-192.png',
        badge: '/icons/icon-192.png',
        data: { url },
        tag: 'admin-notification',
      });
    })()
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || '/';
  const targetUrl = new URL(target, self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      const client = clients.find((item) => item.url === targetUrl);
      return client ? client.focus() : self.clients.openWindow(targetUrl);
    })
  );
});
