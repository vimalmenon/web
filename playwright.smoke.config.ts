import { defineConfig } from "playwright/test";

const apps = [
  { name: "vimalmenon", port: 4173 },
  { name: "completeautomate", port: 4174 },
];

const selectedApps = process.env.SMOKE_APP
  ? apps.filter(({ name }) => name === process.env.SMOKE_APP)
  : apps;

if (process.env.SMOKE_APP && selectedApps.length === 0) {
  throw new Error(`Unknown SMOKE_APP: ${process.env.SMOKE_APP}`);
}

export default defineConfig({
  testDir: "./tests/smoke",
  use: {
    browserName: "chromium",
    colorScheme: "light",
    deviceScaleFactor: 1,
    locale: "en-US",
    reducedMotion: "reduce",
    timezoneId: "UTC",
    viewport: { height: 1000, width: 1440 },
  },
  webServer: selectedApps.map(({ name, port }) => {
    const serverPort = process.env.SMOKE_APP ? 4173 : port;

    return {
      command: `node scripts/serve-export.mjs ${name} ${serverPort}`,
      reuseExistingServer: !process.env.CI,
      stdout: "ignore",
      url: `http://127.0.0.1:${serverPort}/`,
    };
  }),
});
