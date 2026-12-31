import { expect, test } from "playwright/test";
import {
  backlog,
  mainStories,
  storySpecs,
} from "../../apps/admin/src/mocks/fixtures";

test.describe("Story navigation flow", () => {
  test("navigates from home to backlog, opens a story detail, and shows the correct breadcrumb", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await page.addInitScript(
      (arg: {
        items: unknown[];
        mainStories: unknown[];
        specs: Record<string, unknown>;
      }) => {
        const originalFetch = window.fetch.bind(window);
        window.fetch = async (input, init) => {
          const url =
            typeof input === "string"
              ? input
              : input instanceof Request
                ? input.url
                : String(input);
          if (url.startsWith("https://hestia.completeautomate.com")) {
            const parsed = new URL(url);
            const path = parsed.pathname;
            let data: unknown;
            if (path === "/po/backlog") {
              data = { items: arg.items, main_stories: arg.mainStories };
            } else if (path === "/po/suggest-next") {
              data = { recommendation: "", backlog: [], focus_mapped: true };
            } else if (path === "/api/v1/story-features") {
              data = { mapping: {} };
            } else if (path === "/leads/stage-count") {
              data = { counts: {}, total: 0 };
            } else if (path === "/api/v1/telemetry") {
              data = { ok: true };
            } else if (path === "/api/v1/oracle/focus-areas") {
              data = {
                profile: "admin",
                focuses: [],
                active: null,
                features: {},
                fallback: { focuses: [], active: null, features: {} },
                inherited: true,
                version: 0,
                updated_at: null,
              };
            } else if (
              path.startsWith("/po/story/") &&
              path.endsWith("/specs")
            ) {
              const identifier = decodeURIComponent(path.split("/")[3] ?? "");
              data = arg.specs[identifier] ?? {
                identifier,
                acceptance_criteria: "",
                test_notes: "",
                copilot_prompt: "",
                blocked_by: [],
                test_evidence: [],
                started_at: null,
                completed_at: null,
              };
            }
            if (data !== undefined) {
              return new Response(JSON.stringify(data), {
                status: 200,
                headers: { "Content-Type": "application/json" },
              });
            }
          }
          return originalFetch(input, init);
        };
      },
      {
        items: backlog,
        mainStories,
        specs: Object.fromEntries(
          storySpecs.map((spec) => [spec.identifier, spec]),
        ),
      },
    );

    // 1. Start from the home page.
    await page.goto("/");
    await expect(page.locator("main h1")).toBeVisible();

    // 2. Navigate to the backlog from the main navigation.
    const mainNav = page.getByRole("navigation", { name: "Sections" });
    await mainNav.getByRole("link", { name: "Stories", exact: true }).click();
    await expect(page).toHaveURL(/\/stories\/backlog$/);
    await expect(page.locator("main h1")).toContainText("Backlog");

    // 3. Click on a story in the backlog list.
    const storyRow = page
      .getByRole("button", {
        name: /COM-101 — Add mock API mode for admin demos/,
      })
      .first();
    await expect(storyRow).toBeVisible();
    await storyRow.click();
    await expect(page.getByText("Story details & actions")).toBeVisible();

    const detailsLink = page.getByRole("link", {
      name: "View story details for COM-101",
    });
    await expect(detailsLink).toBeVisible();
    await detailsLink.click();

    // 4. Verify the story detail page loads correctly.
    await expect(page).toHaveURL(/\/work\/stories\/epics\/COM-101$/);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /COM-101 — Add mock API mode for admin demos/,
      }),
    ).toBeVisible();
    await expect(
      page.getByText(
        "Story details, acceptance criteria, dependencies and specs.",
      ),
    ).toBeVisible();
    await expect(
      page.locator('[data-lifecycle-target="story-details"]'),
    ).toBeVisible();

    // 5. Verify the breadcrumb shows the correct path.
    const breadcrumb = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(breadcrumb).toBeVisible();
    const breadcrumbList = breadcrumb.getByRole("list");
    await expect(breadcrumbList).toContainText("Epics");
    await expect(breadcrumbList).toContainText("Stories");
    await expect(
      breadcrumb.getByRole("link", { name: "Epics" }),
    ).toHaveAttribute("href", "/work/epics");
    await expect(
      breadcrumb.getByRole("link", { name: "Stories" }),
    ).toHaveAttribute("href", "/stories/backlog");
    await expect(breadcrumbList).toContainText(
      "COM-101 — Add mock API mode for admin demos",
    );

    // 6. Verify no console errors occurred during the flow (excluding CORS errors from external APIs).
    const nonCorsErrors = consoleErrors.filter(
      (error) =>
        !error.includes("CORS") &&
        !error.includes("Access to fetch") &&
        !error.includes("blocked by CORS policy") &&
        !error.includes("Access-Control-Allow-Origin") &&
        !error.includes("Failed to load resource: net::ERR_FAILED"),
    );
    expect(nonCorsErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
