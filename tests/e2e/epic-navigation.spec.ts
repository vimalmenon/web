import { expect, test, type Page, type TestInfo } from "playwright/test";

type MockStory = {
  identifier: string;
  title: string;
  state: string;
  priority: number;
  assignee: string | null;
  parent: string | null;
  url: string | null;
  description: string | null;
  created_at: string;
  created_by: string;
  labels: string[];
};

const EPIC_ID = "COM-90";
const EPIC_TITLE = "Admin observability";

const MOCK_ITEMS: MockStory[] = [
  {
    identifier: EPIC_ID,
    title: EPIC_TITLE,
    state: "In Progress",
    priority: 1,
    assignee: "Maya Chen",
    parent: null,
    url: null,
    description:
      "Admin observability epic used for the epic navigation E2E flow.",
    created_at: "2026-12-01T08:00:00Z",
    created_by: "elara",
    labels: ["epic", "profile:admin"],
  },
  {
    identifier: "COM-101",
    title: "Add mock API mode for admin demos",
    state: "In Progress",
    priority: 1,
    assignee: "Maya Chen",
    parent: EPIC_ID,
    url: null,
    description:
      "Provide deterministic local data for stakeholder walkthroughs.",
    created_at: "2026-12-01T08:00:00Z",
    created_by: "elara",
    labels: ["admin", "developer-experience", "profile:admin"],
  },
  {
    identifier: "COM-102",
    title: "Add service health trend cards",
    state: "Todo",
    priority: 2,
    assignee: "Noah Patel",
    parent: EPIC_ID,
    url: null,
    description: "Show recent uptime and restart history for each service.",
    created_at: "2026-12-02T08:00:00Z",
    created_by: "elara",
    labels: ["observability", "profile:admin"],
  },
];

async function installBacklogFixture(page: Page) {
  await page.addInitScript((items) => {
    const originalFetch = window.fetch.bind(window);
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const url =
        typeof input === "string"
          ? input
          : input instanceof Request
            ? input.url
            : input.toString();
      if (url.includes("/po/backlog")) {
        return new Response(JSON.stringify({ items, main_stories: [] }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url.includes("/audit")) {
        return new Response(JSON.stringify({ items: [] }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url.includes("/leads/stage-count")) {
        return new Response(JSON.stringify({ stages: [] }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url.includes("/telemetry")) {
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url.includes("/api/v1/events")) {
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return originalFetch(input, init);
    };
  }, MOCK_ITEMS);
}

async function snap(page: Page, testInfo: TestInfo, name: string) {
  // Always reload to ensure we have the latest code and no "New version available" banner
  await page.reload();
  await page.waitForLoadState("networkidle");
  await page.waitForSelector("#root *", { timeout: 15000 });

  // Double-check: if banner still appears, click reload again
  const banner = page.locator('[aria-label="New version available"]');
  if (await banner.isVisible().catch(() => false)) {
    await banner.locator('button:has-text("Reload")').click();
    await page.waitForLoadState("networkidle");
    await page.waitForSelector("#root *", { timeout: 15000 });
  }

  const path = testInfo.outputPath(`${name}.png`);
  await page.screenshot({ path, fullPage: true });
  await testInfo.attach(name, { path, contentType: "image/png" });
}

test("navigates from home to an epic detail page with a single breadcrumb and no console errors", async ({
  page,
}, testInfo) => {
  const consoleErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => consoleErrors.push(error.message));

  await installBacklogFixture(page);

  // 1. Start from home page
  await page.goto("/");
  await page.waitForSelector("#root *", { timeout: 15000 });
  await expect(page).toHaveURL(/\/$/);
  await snap(page, testInfo, "01-home");

  // 2. Navigate to epics list via the sidebar
  const sections = page.getByRole("navigation", { name: "Sections" });
  const workToggle = sections.getByRole("button", {
    name: "Toggle Work section",
  });
  if (await workToggle.isVisible()) await workToggle.click();
  await sections.getByRole("link", { name: "Epics", exact: true }).click();
  await expect(page).toHaveURL(/\/work\/epics$/);
  await expect(
    page.getByRole("heading", { name: "Epics", level: 1 }),
  ).toBeVisible();
  const epicLink = page.getByRole("link", { name: EPIC_TITLE, exact: true });
  await expect(epicLink).toBeVisible();
  await snap(page, testInfo, "02-epics-list");

  // 3. Click on an epic
  await epicLink.click();
  await expect(page).toHaveURL(new RegExp(`/work/epics/${EPIC_ID}$`));
  await expect(
    page.getByRole("heading", { name: "Epic overview", level: 1 }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: EPIC_TITLE })).toBeVisible();

  // 4. Verify single full breadcrumb trail
  const breadcrumb = page.getByRole("navigation", { name: "Breadcrumb" });
  await expect(breadcrumb).toHaveCount(1);
  await expect(breadcrumb.getByRole("listitem")).toHaveText([
    "Home",
    "Work",
    "Epics",
    EPIC_TITLE,
  ]);
  await expect(breadcrumb.getByRole("link", { name: "Home" })).toHaveAttribute(
    "href",
    "/",
  );
  await expect(breadcrumb.getByRole("link", { name: "Work" })).toHaveAttribute(
    "href",
    "/work/stories",
  );
  await expect(breadcrumb.getByRole("link", { name: "Epics" })).toHaveAttribute(
    "href",
    "/work/epics",
  );
  await snap(page, testInfo, "03-epic-detail");

  // 5. Verify no console errors (excluding CORS errors from external APIs)
  const nonCorsErrors = consoleErrors.filter(
    (error) =>
      !error.includes("CORS") &&
      !error.includes("Access to fetch") &&
      !error.includes("blocked by CORS policy") &&
      !error.includes("Access-Control-Allow-Origin") &&
      !error.includes("Failed to load resource: net::ERR_FAILED"),
  );
  expect(nonCorsErrors).toEqual([]);
});
