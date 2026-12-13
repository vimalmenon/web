import { defineConfig } from "playwright/test";

export default defineConfig({
  testDir: "./tests/responsive",
  use: {
    baseURL: "http://127.0.0.1:4175",
    browserName: "chromium",
    colorScheme: "light",
    deviceScaleFactor: 1,
    locale: "en-US",
    reducedMotion: "reduce",
    timezoneId: "UTC",
    viewport: { width: 375, height: 812 },
  },
  webServer: {
    command:
      "npm run preview -w @repo/admin -- --host 127.0.0.1 --port 4175 --strictPort",
    url: "http://127.0.0.1:4175/",
    reuseExistingServer: !process.env.CI,
    stdout: "ignore",
  },
});
