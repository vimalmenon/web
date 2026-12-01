import { defineConfig } from "playwright/test";

const apps = [
  { name: "vimalmenon", port: 4173 },
  { name: "completeautomate", port: 4174 },
];

const selectedApps = process.env.VISUAL_APP
  ? apps.filter(({ name }) => name === process.env.VISUAL_APP)
  : apps;

if (process.env.VISUAL_APP && selectedApps.length === 0) {
  throw new Error(`Unknown VISUAL_APP: ${process.env.VISUAL_APP}`);
}

export default defineConfig({
  testDir: "./tests/visual",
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
    const serverPort = process.env.VISUAL_APP ? 4173 : port;
    return {
      command: `python3 -m http.server ${serverPort} --directory apps/${name}/out`,
      reuseExistingServer: !process.env.CI,
      stdout: "ignore",
      url: `http://127.0.0.1:${serverPort}/`,
    };
  }),
});
