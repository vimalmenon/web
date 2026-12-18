import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    coverage: {
      provider: 'v8',
      reporter: ['text'],
      include: ['src/components/ui/StoryRow.tsx'],
      reportsDirectory: './coverage',
    },
  },
});
