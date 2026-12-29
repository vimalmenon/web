import { expect, test } from 'playwright/test';

test.describe('Story navigation flow', () => {
  test('navigates from home to backlog to story detail', async ({ page }) => {
    // Collect console errors (excluding 404s for non-critical resources)
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error' && !msg.text().includes('404')) {
        consoleErrors.push(msg.text());
      }
    });

    // Start from home page
    await page.goto('/');
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('h1')).toContainText('Service bookmarks');

    // Navigate to backlog via sidebar
    await page.click('nav[aria-label="Sections"] >> text=Stories');
    await expect(page).toHaveURL(/\/stories\/backlog/);
    await expect(page.locator('h1')).toContainText('Backlog');

    // Verify backlog loads with stories
    await expect(page.locator('text=COM-101')).toBeVisible();

    // Navigate directly to story detail (since backlog doesn't have direct links)
    await page.goto('/work/stories/epics/COM-101');
    await expect(page).toHaveURL(/\/work\/stories\/epics\/COM-101/);

    // Verify story detail loads correctly
    await expect(page.locator('h1')).toContainText('COM-101');
    await expect(page.locator('h1')).toContainText('Add mock API mode for admin demos');

    // Verify breadcrumb shows correct path
    const breadcrumb = page.locator('nav[aria-label="Breadcrumb"]');
    await expect(breadcrumb).toBeVisible();
    await expect(breadcrumb).toContainText('Epics');
    await expect(breadcrumb).toContainText('COM-101');

    // Verify no console errors
    expect(consoleErrors).toEqual([]);
  });
});
