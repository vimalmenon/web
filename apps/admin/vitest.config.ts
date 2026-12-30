import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: [fileURLToPath(new URL('./vitest.setup.ts', import.meta.url))],
    globalSetup: [fileURLToPath(new URL('./vitest.global-setup.ts', import.meta.url))],
    testTimeout: 15000,
    coverage: {
      provider: 'v8',
      reporter: ['text'],
      include: [
        'src/**/*.tsx',
        // Explicit badge-source coverage includes (COM-1323):
        'src/components/ui/Badge.tsx',
        'src/styles/design-tokens.ts',
        'src/compliance-tests/complianceBadge.test.tsx',
      ],
      thresholds: {
        statements: 70,
        branches: 70,
        functions: 70,
        lines: 70,
      },
      reportsDirectory: './coverage',
    },
  },
});
