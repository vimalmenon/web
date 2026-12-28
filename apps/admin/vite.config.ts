import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const SW_TEMPLATE = fileURLToPath(new URL('./src/service-worker.template.js', import.meta.url));

// Files served from public/ (copied verbatim, so absent from the Rollup
// bundle) that still belong in the precache: the shell must paint offline.
const PUBLIC_PRECACHE = [
  '/',
  '/index.html',
  '/offline.html',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-512-maskable.png',
  '/icons/apple-touch-icon.png',
  '/avatars/oracle.jpg',
  '/avatars/product-owner.jpg',
  '/avatars/sophia.jpg',
];

/**
 * Emits dist/sw.js from src/service-worker.template.js with the real build
 * version and the full
 * precache manifest (every content-hashed chunk the build produced).
 */
function pwaServiceWorker(): Plugin {
  return {
    name: 'admin-pwa-service-worker',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const bundled = Object.keys(bundle)
        .filter((fileName) => !fileName.endsWith('.map') && fileName !== 'sw.js')
        .map((fileName) => `/${fileName}`);
      const precache = [...new Set([...PUBLIC_PRECACHE, ...bundled])].sort();
      const version = (process.env.GITHUB_SHA ?? String(Date.now())).slice(0, 12);

      const source = readFileSync(SW_TEMPLATE, 'utf8')
        .replace('__BUILD_VERSION__', JSON.stringify(version))
        .replace('__PRECACHE_MANIFEST__', JSON.stringify(precache, null, 2));

      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), pwaServiceWorker()],
  build: {
    outDir: 'dist',
    rollupOptions: {
      plugins: [
        {
          name: 'resolve-prop-types',
          resolveId(source) {
            if (source === 'prop-types') {
              return this.resolve('prop-types/index.js', undefined, { skipSelf: true });
            }
          },
        },
      ],
    },
  },
  optimizeDeps: {
    include: ['@dabeng/react-orgchart', 'prop-types'],
  },
});
