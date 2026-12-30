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

  // Always reload to ensure we have the latest code and no "New version available" banner
  await page.reload();
  await page.waitForLoadState("networkidle");
  await page.waitForSelector("#root *", { timeout: 15000 });
  await expect(page.locator("main h1")).toBeVisible();

  // Double-check: if banner still appears, click reload again
  const banner = page.locator('[aria-label="New version available"]');
  if (await banner.isVisible().catch(() => false)) {
    await banner.locator('button:has-text("Reload")').click();
    await page.waitForLoadState("networkidle");
    await page.waitForSelector("#root *", { timeout: 15000 });
    await expect(page.locator("main h1")).toBeVisible();
  }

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
