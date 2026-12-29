import { expect, test } from "playwright/test";

test.describe("Admin visual regression tests", () => {
  test("backlog page matches baseline", async ({ page }) => {
    await page.goto("/stories/backlog");
    await page.waitForSelector("#root *", { timeout: 15000 });
    await expect(page.locator("main h1")).toBeVisible();
    await page.waitForTimeout(800);
    
    await expect(page).toHaveScreenshot("backlog-page.png", {
      animations: "disabled",
      caret: "hide",
      fullPage: true,
    });
  });

  test("work/epics list page matches baseline", async ({ page }) => {
    await page.goto("/work/stories/epics");
    await page.waitForSelector("#root *", { timeout: 15000 });
    await expect(page.locator("main h1")).toBeVisible();
    await page.waitForTimeout(800);
    
    await expect(page).toHaveScreenshot("work-epics-list.png", {
      animations: "disabled",
      caret: "hide",
      fullPage: true,
    });
  });

  test("epic detail page matches baseline", async ({ page }) => {
    await page.goto("/work/epics/COM-90");
    await page.waitForSelector("#root *", { timeout: 15000 });
    await expect(page.locator("main h1")).toBeVisible();
    await page.waitForTimeout(800);
    
    await expect(page).toHaveScreenshot("epic-detail-COM-90.png", {
      animations: "disabled",
      caret: "hide",
      fullPage: true,
    });
  });

  test("story detail page matches baseline", async ({ page }) => {
    await page.goto("/work/stories/epics/COM-101");
    await page.waitForSelector("#root *", { timeout: 15000 });
    await expect(page.locator("main h1")).toBeVisible();
    await page.waitForTimeout(800);
    
    await expect(page).toHaveScreenshot("story-detail-COM-101.png", {
      animations: "disabled",
      caret: "hide",
      fullPage: true,
    });
  });

  test("agent detail page matches baseline", async ({ page }) => {
    await page.goto("/agents/sophia");
    await page.waitForSelector("#root *", { timeout: 15000 });
    await expect(page.locator("main h1")).toBeVisible();
    await page.waitForTimeout(800);
    
    await expect(page).toHaveScreenshot("agent-detail-sophia.png", {
      animations: "disabled",
      caret: "hide",
      fullPage: true,
    });
  });
});
