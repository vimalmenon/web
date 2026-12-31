// @vitest-environment node

// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { existsSync, readFileSync } from 'node:fs';
// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

/**
 * The admin service worker (src/service-worker.template.js) is a build-time
 * template: vite.config.ts
 * injects the precache manifest and build version and emits /sw.js. These tests
 * run the template against a fake Cache Storage + fetch so the offline shell
 * behaviour is pinned without a browser.
 */

const ORIGIN = 'https://admin.example.test';
const VERSION = 'testbuild';
const CACHE_NAME = `admin-shell-${VERSION}`;
const SW_SOURCE = readFileSync(
  fileURLToPath(new URL('./service-worker.template.js', import.meta.url)),
  'utf8'
);

const MANIFEST = [
  '/index.html',
  '/offline.html',
  '/manifest.webmanifest',
  '/assets/index-abc123.js',
  '/assets/index-def456.css',
  '/icons/icon-192.png',
];

interface FakeRequest {
  url: string;
  method: string;
  mode: string;
  cache: string;
}

interface FakeResponse {
  ok: boolean;
  status: number;
  url: string;
  body: string;
  clone: () => FakeResponse;
}

function resolve(url: string): string {
  return new URL(url, ORIGIN).href;
}

function requestFor(path: string, init: Partial<FakeRequest> = {}): FakeRequest {
  return { url: resolve(path), method: 'GET', mode: 'cors', cache: 'default', ...init };
}

function makeResponse(url: string, body: string, status = 200): FakeResponse {
  return {
    ok: status < 400,
    status,
    url,
    body,
    clone: () => makeResponse(url, body, status),
  };
}

class FakeCache {
  entries = new Map<string, FakeResponse>();

  async addAll(requests: FakeRequest[]) {
    for (const request of requests) {
      this.entries.set(request.url, makeResponse(request.url, `precache:${request.url}`));
    }
  }

  async put(request: FakeRequest | string, response: FakeResponse) {
    const key = typeof request === 'string' ? resolve(request) : request.url;
    this.entries.set(key, response);
  }

  async match(request: FakeRequest | string) {
    const key = typeof request === 'string' ? resolve(request) : request.url;
    return this.entries.get(key);
  }
}

class FakeCaches {
  stores = new Map<string, FakeCache>();

  async open(name: string) {
    let store = this.stores.get(name);
    if (!store) {
      store = new FakeCache();
      this.stores.set(name, store);
    }
    return store;
  }

  async keys() {
    return [...this.stores.keys()];
  }

  async delete(name: string) {
    return this.stores.delete(name);
  }

  async match(request: FakeRequest | string) {
    for (const store of this.stores.values()) {
      const hit = await store.match(request);
      if (hit) return hit;
    }
    return undefined;
  }
}

type FetchImpl = (request: FakeRequest) => Promise<FakeResponse>;

function loadWorker(fetchImpl: FetchImpl) {
  const listeners = new Map<string, (event: never) => void>();
  const skipWaiting = vi.fn();
  const claim = vi.fn(async () => {});
  const fakeSelf = {
    location: { origin: ORIGIN },
    addEventListener: (type: string, handler: (event: never) => void) => {
      listeners.set(type, handler);
    },
    skipWaiting,
    clients: { claim, matchAll: async () => [] },
    registration: { showNotification: vi.fn() },
  };
  const caches = new FakeCaches();
  const fetchMock = vi.fn((request: FakeRequest) => fetchImpl(request));

  const source = SW_SOURCE.replace('__BUILD_VERSION__', JSON.stringify(VERSION)).replace(
    '__PRECACHE_MANIFEST__',
    JSON.stringify(MANIFEST)
  );

  // The worker script is plain JS that talks to globals; run it with fakes.
  const run = new Function('self', 'caches', 'fetch', 'Request', source) as (
    selfArg: unknown,
    cachesArg: unknown,
    fetchArg: unknown,
    requestArg: unknown
  ) => void;

  class FakeRequestCtor {
    url: string;
    cache: string;

    constructor(input: string | FakeRequest, init: { cache?: string } = {}) {
      this.url = typeof input === 'string' ? resolve(input) : input.url;
      this.cache = init.cache ?? 'default';
    }
  }

  run(fakeSelf, caches, fetchMock, FakeRequestCtor);

  const lifecycle = async (type: string) => {
    let pending: Promise<unknown> | undefined;
    listeners.get(type)!({
      waitUntil: (promise: Promise<unknown>) => {
        pending = promise;
      },
    } as never);
    await pending;
  };

  const fetchEvent = async (request: FakeRequest) => {
    let responded: Promise<FakeResponse | undefined> | undefined;
    listeners.get('fetch')!({
      request,
      respondWith: (promise: Promise<FakeResponse | undefined>) => {
        responded = promise;
      },
    } as never);
    return responded ? await responded : undefined;
  };

  return {
    caches,
    fetchMock,
    skipWaiting,
    claim,
    install: () => lifecycle('install'),
    activate: () => lifecycle('activate'),
    fetchEvent,
  };
}

const online: FetchImpl = async (request) => makeResponse(request.url, `network:${request.url}`);

describe('admin service worker', () => {
  it('precaches every build asset on install so the shell works offline', async () => {
    const worker = loadWorker(online);

    await worker.install();

    const store = await worker.caches.open(CACHE_NAME);
    expect([...store.entries.keys()].sort()).toEqual([...MANIFEST].sort().map(resolve));
    expect(worker.skipWaiting).toHaveBeenCalled();
  });

  it('drops older shell caches and claims clients on activate', async () => {
    const worker = loadWorker(online);
    await worker.install();
    await worker.caches.open('admin-shell-oldbuild');
    await worker.caches.open('admin-health-v1');

    await worker.activate();

    expect(await worker.caches.keys()).toEqual([CACHE_NAME, 'admin-health-v1']);
    expect(worker.claim).toHaveBeenCalled();
  });

  it('serves the cached shell when a navigation fails offline', async () => {
    const worker = loadWorker(async () => {
      throw new TypeError('offline');
    });
    await worker.install();

    const response = await worker.fetchEvent(requestFor('/stories/COM-1', { mode: 'navigate' }));

    expect(response?.body).toBe(`precache:${resolve('/index.html')}`);
  });

  it('serves a fresh navigation online and refreshes the cached shell', async () => {
    const worker = loadWorker(async (request) =>
      makeResponse(request.url, '<html>fresh deploy</html>')
    );
    await worker.install();

    const response = await worker.fetchEvent(requestFor('/stories/COM-1', { mode: 'navigate' }));

    expect(response?.body).toBe('<html>fresh deploy</html>');
    const store = await worker.caches.open(CACHE_NAME);
    expect((await store.match('/index.html'))?.body).toBe('<html>fresh deploy</html>');
  });

  it('never lets an SSO redirect overwrite the cached shell', async () => {
    const worker = loadWorker(async () =>
      makeResponse('https://auth.example.test/login', '<html>login</html>')
    );
    await worker.install();

    const response = await worker.fetchEvent(requestFor('/stories', { mode: 'navigate' }));

    expect(response?.body).toBe('<html>login</html>');
    const store = await worker.caches.open(CACHE_NAME);
    expect((await store.match('/index.html'))?.body).toBe(`precache:${resolve('/index.html')}`);
  });

  it('falls back to the cached shell when the server answers 5xx', async () => {
    const worker = loadWorker(async (request) => makeResponse(request.url, 'bad gateway', 502));
    await worker.install();

    const response = await worker.fetchEvent(requestFor('/', { mode: 'navigate' }));

    expect(response?.body).toBe(`precache:${resolve('/index.html')}`);
  });

  it('answers a navigation from the cache when the network hangs', async () => {
    vi.useFakeTimers();
    try {
      const worker = loadWorker(() => new Promise<FakeResponse>(() => {}));
      await worker.install();

      const pending = worker.fetchEvent(requestFor('/stories', { mode: 'navigate' }));
      await vi.advanceTimersByTimeAsync(5000);

      expect((await pending)?.body).toBe(`precache:${resolve('/index.html')}`);
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows offline.html when there is no cached shell yet', async () => {
    const worker = loadWorker(async () => {
      throw new TypeError('offline');
    });
    const offlineStore = await worker.caches.open(CACHE_NAME);
    await offlineStore.put('/offline.html', makeResponse(resolve('/offline.html'), 'offline-card'));

    const response = await worker.fetchEvent(requestFor('/', { mode: 'navigate' }));

    expect(response?.body).toBe('offline-card');
  });

  it('caches hashed assets on first fetch and serves them from cache afterwards', async () => {
    const worker = loadWorker(online);

    const first = await worker.fetchEvent(requestFor('/assets/index-abc123.js'));
    const second = await worker.fetchEvent(requestFor('/assets/index-abc123.js'));

    expect(first?.body).toBe(`network:${resolve('/assets/index-abc123.js')}`);
    expect(second?.body).toBe(`network:${resolve('/assets/index-abc123.js')}`);
    expect(worker.fetchMock).toHaveBeenCalledTimes(1);
  });

  it('leaves cross-origin API calls and non-GET requests to the browser', async () => {
    const worker = loadWorker(online);

    const crossOrigin = await worker.fetchEvent({
      url: 'https://hestia.completeautomate.com/api/v1/stories',
      method: 'GET',
      mode: 'cors',
      cache: 'default',
    });
    const post = await worker.fetchEvent(requestFor('/api/v1/stories', { method: 'POST' }));

    expect(crossOrigin).toBeUndefined();
    expect(post).toBeUndefined();
    expect(worker.fetchMock).not.toHaveBeenCalled();
  });

  it('keeps the self-health probe in its own cache with a network-first policy', async () => {
    let healthy = true;
    const worker = loadWorker(async (request) => {
      if (!healthy) throw new TypeError('offline');
      return makeResponse(request.url, '{"status":"ok"}');
    });
    await worker.install();

    await worker.fetchEvent(requestFor('/api/v1/self-health'));
    healthy = false;
    const cached = await worker.fetchEvent(requestFor('/api/v1/self-health'));

    expect(cached?.body).toBe('{"status":"ok"}');
    expect(await worker.caches.keys()).toContain('admin-health-v1');
  });
});

describe('build output', () => {
  it('emits dist/sw.js from the admin build', () => {
    const distIndexPath = fileURLToPath(new URL('../dist/index.html', import.meta.url));
    if (!existsSync(distIndexPath)) {
      return;
    }
    const distSwPath = fileURLToPath(new URL('../dist/sw.js', import.meta.url));
    expect(existsSync(distSwPath), 'dist/sw.js must exist after the admin build').toBe(true);
  });

  it('does not contain the literal __BUILD_VERSION__ placeholder in dist/sw.js', () => {
    const distSwPath = fileURLToPath(new URL('../dist/sw.js', import.meta.url));
    if (!existsSync(distSwPath)) {
      return;
    }
    const distSw = readFileSync(distSwPath, 'utf8');
    expect(distSw).not.toContain('__BUILD_VERSION__');
  });

  it('verifies the precache manifest in dist/sw.js is non-empty', () => {
    const distSwPath = fileURLToPath(new URL('../dist/sw.js', import.meta.url));
    if (!existsSync(distSwPath)) {
      // Skip if dist/sw.js doesn't exist (e.g., in CI before build)
      return;
    }
    const distSw = readFileSync(distSwPath, 'utf8');

    // Extract the PRECACHE_URLS array from the emitted service worker source.
    // The array is emitted as a JSON array literal starting with "const PRECACHE_URLS = ["
    const match = distSw.match(/const PRECACHE_URLS\s*=\s*(\[[\s\S]*?\]);/);
    if (!match) {
      throw new Error(
        'Could not find PRECACHE_URLS array in dist/sw.js. The build may have failed to inject the manifest.'
      );
    }

    const manifestJson = match[1];
    let manifest: string[];
    try {
      manifest = JSON.parse(manifestJson);
    } catch (error) {
      throw new Error(
        `Failed to parse PRECACHE_URLS array from dist/sw.js: ${error instanceof Error ? error.message : String(error)}`
      );
    }

    expect(Array.isArray(manifest)).toBe(true);
    expect(manifest.length).toBeGreaterThan(0);
    expect(manifest).toContain('/');
  });
});
