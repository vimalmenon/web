import { expect, test } from "playwright/test";

const apps = [
  { name: "vimalmenon", port: 4173 },
  { name: "completeautomate", port: 4174 },
];

for (const app of apps) {
  test(`${app.name} homepage matches its screenshot`, async ({ page }) => {
    test.skip(
      Boolean(process.env.VISUAL_APP) && process.env.VISUAL_APP !== app.name,
    );

    const port = process.env.VISUAL_APP ? 4173 : app.port;
    const url = `http://127.0.0.1:${port}/`;
    const response = await page.goto(url);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);

    await page.evaluate(async () => {
      const step = Math.floor(window.innerHeight * 0.75);
      for (
        let top = 0;
        top < document.documentElement.scrollHeight;
        top += step
      ) {
        window.scrollTo({ behavior: "instant", top });
        await new Promise((resolve) => setTimeout(resolve, 900));
      }
      window.scrollTo({ behavior: "instant", top: 0 });
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
    });

    await expect(page).toHaveScreenshot(`${app.name}-homepage.png`, {
      animations: "disabled",
      caret: "hide",
      fullPage: true,
    });
  });
}

test("vimalmenon contact page matches its screenshot", async ({ page }) => {
  test.skip(
    Boolean(process.env.VISUAL_APP) && process.env.VISUAL_APP !== "vimalmenon",
  );

  const response = await page.goto("http://127.0.0.1:4173/contact/");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);

  await expect(page).toHaveScreenshot("vimalmenon-contact-page.png", {
    animations: "disabled",
    caret: "hide",
    fullPage: true,
  });
});
