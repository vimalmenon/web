import { defineConfig } from "playwright/test";

const apps = [
  { name: "vimalmenon", port: 4173 },
  { name: "completeautomate", port: 4174 },
];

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
  webServer: apps.map(({ name, port }) => ({
    command: `python3 -m http.server ${port} --directory apps/${name}/out`,
    reuseExistingServer: !process.env.CI,
    stdout: "ignore",
    url: `http://127.0.0.1:${port}/`,
  })),
});
