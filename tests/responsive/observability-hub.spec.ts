import { expect, test, type Page } from "playwright/test";

test.use({ viewport: { width: 375, height: 812 } });

const ROUTES = [
  { name: "observability", path: "/observability" },
  { name: "architecture", path: "/architecture" },
  { name: "anomalies", path: "/anomalies" },
  { name: "release-notes", path: "/release-notes" },
  { name: "logs", path: "/logs" },
  { name: "activity", path: "/activity" },
  { name: "metrics", path: "/metrics" },
  { name: "alerts", path: "/alerts" },
  { name: "schedules", path: "/schedules" },
];

const KNOWN_OFFENDERS = new Set<string>([]);

async function expectNoHorizontalScroll(page: Page, routeName: string) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));

  if (scrollWidth > clientWidth && KNOWN_OFFENDERS.has(routeName)) {
    console.warn(
      `Known responsive overflow on ${routeName}: scrollWidth=${scrollWidth}, clientWidth=${clientWidth}`,
    );
    return;
  }

  expect(
    scrollWidth,
    `${routeName} has horizontal overflow: scrollWidth=${scrollWidth}, clientWidth=${clientWidth}`,
  ).toBeLessThanOrEqual(clientWidth);
}

for (const route of ROUTES) {
  test(`${route.name} has no horizontal scroll`, async ({ page }) => {
    await page.goto(route.path);
    await page.waitForSelector("#root *", { timeout: 15000 });
    await page.waitForTimeout(750);
    await expectNoHorizontalScroll(page, route.name);
  });
}
