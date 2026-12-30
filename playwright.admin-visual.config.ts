import { defineConfig } from "playwright/test";

export default defineConfig({
  testDir: "./tests/admin-visual",
  expect: {
    toHaveScreenshot: {
      maxDiffPixels: 200,
      threshold: 0.1,
    },
  },
  use: {
    baseURL: "http://127.0.0.1:4176",
    browserName: "chromium",
    colorScheme: "light",
    deviceScaleFactor: 1,
    locale: "en-US",
    reducedMotion: "reduce",
    timezoneId: "UTC",
    viewport: { height: 1000, width: 1440 },
  },
  webServer: {
    command:
      "VITE_USE_MOCK_API=true npm run preview -w @repo/admin -- --host 127.0.0.1 --port 4176 --strictPort",
    url: "http://127.0.0.1:4176/",
    reuseExistingServer: !process.env.CI,
    stdout: "ignore",
    timeout: 120 * 1000,
  },
});
