# Admin Visual Regression Tests

Playwright visual regression tests for the admin dashboard pages. These tests capture screenshots of key pages and compare them against stored baselines to detect unintended visual changes.

## Pages Covered

- **Backlog page** (`/stories/backlog`) - Story backlog with filters and search
- **Work/Epics list** (`/work/stories/epics`) - Epic list with search and filters
- **Epic detail** (`/work/epics/COM-90`) - Single epic view with child stories
- **Story detail** (`/work/stories/epics/COM-101`) - Individual story view
- **Agent detail** (`/agents/sophia`) - Agent profile and objectives

## Running Tests

### Run visual regression tests

```bash
npm run test:visual:admin
```

This builds the admin app with mock API data and runs all visual tests.

### Update baseline screenshots

When you intentionally change the UI and need to update the baselines:

```bash
npm run test:visual:admin:update
```

This regenerates all baseline screenshots in `tests/admin-visual/admin-pages.spec.ts-snapshots/`.

### Run in CI

```bash
npm run test:visual:admin:ci
```

The CI environment runs tests without rebuilding (assumes the app is already built).

## Test Configuration

- **Config file**: `playwright.admin-visual.config.ts`
- **Port**: 4176 (admin app with mock API)
- **Viewport**: 1440x1000 (desktop)
- **Max diff pixels**: 200 (allows for antialiasing variations)
- **Threshold**: 0.1 (pixel color difference threshold)

## Baseline Screenshots

Baselines are stored in `tests/admin-visual/admin-pages.spec.ts-snapshots/` with platform-specific suffixes (e.g., `backlog-page-darwin.png` for macOS).

### When to update baselines

Update baselines when:
- ✅ Intentional UI redesign or layout changes
- ✅ New design system components
- ✅ Typography or color palette updates
- ✅ Adding/removing page sections

### When NOT to update baselines

Do NOT update baselines when:
- ❌ Visual regression is caused by a bug
- ❌ Unintended layout shifts or broken components
- ❌ Missing or broken assets

## Mock Data

Tests use mock API data from `apps/admin/src/mocks/fixtures.ts`. The admin app is built with `VITE_USE_MOCK_API=true` to enable deterministic test data.

Key fixtures:
- **Epic**: COM-90 (Admin observability)
- **Story**: COM-101 (Add mock API mode for admin demos)
- **Agent**: sophia (Ask Sophia)

## Troubleshooting

### Tests fail with "Screenshot differs from baseline"

1. Check the diff image in `test-results/` to see what changed
2. If the change is intentional, run `npm run test:visual:admin:update`
3. If the change is unintentional, investigate the UI change

### Tests timeout waiting for content

The tests wait for:
1. `#root *` selector (app mounted)
2. `main h1` visibility (page loaded)
3. 800ms additional delay (animations/fonts)

If pages load slowly in CI, consider increasing the timeout in the config.

### Platform-specific baselines

Playwright generates platform-specific baselines (darwin/linux). If you're on a different platform than CI, you may need to update baselines in CI or use Docker for consistent rendering.

## Adding New Pages

To add a new page to visual regression tests:

1. Add the route to `tests/admin-visual/admin-pages.spec.ts`
2. Ensure the page has deterministic mock data in `apps/admin/src/mocks/fixtures.ts`
3. Run `npm run test:visual:admin:update` to generate the baseline
4. Commit the new baseline screenshot

Example:

```typescript
test("new page matches baseline", async ({ page }) => {
  await page.goto("/new-page");
  await page.waitForSelector("#root *", { timeout: 15000 });
  await expect(page.locator("main h1")).toBeVisible();
  await page.waitForTimeout(800);
  
  await expect(page).toHaveScreenshot("new-page.png", {
    animations: "disabled",
    caret: "hide",
    fullPage: true,
  });
});
```

## Related Documentation

- [Playwright Visual Comparisons](https://playwright.dev/docs/test-snapshots)
- [Admin Mock API](../apps/admin/src/mocks/README.md)
- [CI Configuration](../.github/workflows/ci.yml)
