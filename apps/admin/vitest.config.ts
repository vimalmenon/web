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
    coverage: {
      provider: 'v8',
      reporter: ['text'],
      // Changed admin components + lib covered by this story's gate.
      include: [
        'src/components/ui/StoryRow.tsx',
        'src/lib/hubKnowledge.ts',
        'src/pages/AgentDetail.tsx',
        'src/pages/RetroPage.tsx',
        'src/pages/StoryDetailPage.tsx',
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
