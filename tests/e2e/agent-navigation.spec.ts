import { expect, test } from "playwright/test";

test.describe("Agent navigation E2E", () => {
  test("home → agents → agent detail loads with no console errors", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (message) => {
      if (message.type() !== "error") {
        return;
      }
      // Ignore benign SPA navigation aborts — in-flight requests cancelled by
      // client-side routing are not application errors.
      if (/Failed to load resource: net::ERR_ABORTED/.test(message.text())) {
        return;
      }
      consoleErrors.push(message.text());
    });

    // 1. Start from home page
    await page.goto("/");
    await page.waitForSelector("#root *", { timeout: 15000 });

    // 2. Navigate to the agents page
    await page.goto("/agents");
    await expect(page.locator("main h1")).toHaveText("AI Team");

    // 3. Click on an agent (Ask Sophia)
    await page.getByRole("link", { name: /Ask Sophia/ }).first().click();

    // 4. Verify agent detail loads correctly
    await expect(page).toHaveURL(/\/agents\/sophia/);
    await expect(
      page.getByRole("heading", { name: "Ask Sophia" })
    ).toBeVisible({ timeout: 15000 });

    // 5. Verify no console errors occurred during the flow
    expect(consoleErrors).toEqual([]);
  });
});
