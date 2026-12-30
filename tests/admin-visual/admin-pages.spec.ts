import { expect, test } from "playwright/test";

const PAGES = [
  { name: "backlog-page", path: "/stories/backlog" },
  { name: "work-epics-list", path: "/work/stories/epics" },
  { name: "epic-detail-COM-90", path: "/work/epics/COM-90" },
  { name: "story-detail-COM-101", path: "/work/stories/epics/COM-101" },
  { name: "agent-detail-sophia", path: "/agents/sophia" },
];

async function capture(
  page: import("playwright/test").Page,
  targetPath: string,
) {
  await page.goto(targetPath);
  await page.waitForSelector("#root *", { timeout: 15000 });
  await expect(page.locator("main h1")).toBeVisible();

  // Unregister service worker and clear caches to prevent "New version available" banner
  await page.evaluate(async () => {
    if ("serviceWorker" in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((reg) => reg.unregister()));
    }
    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    }
  });

  // Reload to get fresh content without service worker interference
  await page.reload();
  await page.waitForLoadState("networkidle");
  await page.waitForSelector("#root *", { timeout: 15000 });
  await expect(page.locator("main h1")).toBeVisible();

  await page.waitForTimeout(800);
}

test.describe("Admin visual regression tests — desktop", () => {
  for (const { name, path } of PAGES) {
    test(`${name} matches baseline`, async ({ page }) => {
      await capture(page, path);

      await expect(page).toHaveScreenshot(`${name}.png`, {
        animations: "disabled",
        caret: "hide",
        fullPage: true,
      });
    });
  }
});

test.describe("Admin visual regression tests — mobile", () => {
  test.use({ viewport: { height: 812, width: 375 } });

  for (const { name, path } of PAGES) {
    test(`${name} matches mobile baseline`, async ({ page }) => {
      await capture(page, path);

      await expect(page).toHaveScreenshot(`${name}-mobile.png`, {
        animations: "disabled",
        caret: "hide",
        fullPage: true,
      });
    });
  }
});
