import { expect, type Page, test } from "playwright/test";

test.use({ viewport: { height: 812, width: 375 } });

async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const { clientWidth, scrollWidth } = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(scrollWidth, `${page.url()} document width`).toBeLessThanOrEqual(
    clientWidth,
  );
}

test("switches the active profile and clears the resulting backlog filter", async ({
  page,
}) => {
  await page.goto("/stories/backlog?profile=completeautomate");
  await expect(page.locator("#root main h1")).toBeVisible();

  const switcher = page.getByRole("combobox", { name: "Product profile" });
  await expect(switcher).toBeVisible();
  await expect(switcher).toHaveText("Complete Automate");
  expect((await switcher.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await expect(page.getByText("Active: Complete Automate")).toBeVisible();

  await switcher.focus();
  await expect(switcher).toBeFocused();
  await expect(switcher).toHaveCSS("outline-width", "2px");
  await switcher.click();
  await expect(page.getByRole("option")).toHaveText([
    "Admin",
    "Complete Automate",
    "Vimal Menon",
  ]);
  await expect(
    page.getByRole("option", { name: "Complete Automate", selected: true }),
  ).toBeVisible();
  await page.getByRole("option", { name: "Vimal Menon" }).click();
  await expect(page).toHaveURL(/[?&]profile=vimalmenon\b/);
  await expect(page.getByText("Active: Vimal Menon")).toBeVisible();
  await expect(
    page.locator('[role="status"][aria-live="polite"]').filter({
      hasText: "Active profile changed to Vimal Menon.",
    }),
  ).toHaveCount(1);

  await page.getByText("Filters", { exact: true }).click();
  const backlogFilter = page.getByRole("combobox", { name: "Backlog profile" });
  await expect(backlogFilter).toHaveText("Vimal Menon");
  await expect(
    page.getByText("No stories in the selected profile Vimal Menon."),
  ).toBeVisible();
  const clear = page.getByRole("button", { name: "Clear profile filter" });
  await expect(clear).toBeVisible();
  expect((await clear.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await clear.click();
  await expect(backlogFilter).toHaveText("All");
  await expectNoHorizontalOverflow(page);
});

for (const route of [
  "/",
  "/features",
  "/stories/grooming",
  "/team/product-owner/overview",
  "/team/oracle",
]) {
  test(`${route} shows canonical profile labels without overflow`, async ({
    page,
  }) => {
    await page.goto(`${route}?profile=completeautomate`);
    await expect(page.locator("#root main h1")).toBeVisible();
    await expect(
      page.getByRole("combobox", { name: "Product profile" }),
    ).toHaveText("Complete Automate");

    if (route === "/team/oracle") {
      await page.getByRole("tab", { exact: true, name: "Scope" }).click();
      await expect(
        page.getByRole("button", { exact: true, name: "Complete Automate" }),
      ).toHaveAttribute("aria-current", "true");
    } else {
      await expect(
        page.getByText("Showing Complete Automate", { exact: true }),
      ).toBeVisible();
    }
    await page.waitForLoadState("networkidle");
    await expect(
      page.getByText("Showing completeautomate", { exact: true }),
    ).toHaveCount(0);
    await expectNoHorizontalOverflow(page);
  });
}
