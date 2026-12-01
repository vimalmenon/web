import { expect, test } from "playwright/test";

const apps = [
  { name: "vimalmenon", url: "http://127.0.0.1:4173/" },
  { name: "completeautomate", url: "http://127.0.0.1:4174/" },
];

for (const app of apps) {
  test(`${app.name} homepage matches its screenshot`, async ({ page }) => {
    const response = await page.goto(app.url);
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
