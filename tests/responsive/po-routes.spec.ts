import { expect, test, type Page } from "playwright/test";

test.use({ viewport: { width: 375, height: 812 } });

const ROUTES = [
  { name: "dashboard", path: "/" },
  { name: "about", path: "/about" },
  { name: "agents", path: "/agents" },
  { name: "overview", path: "/team/product-owner/overview" },
  {
    heading: "Epics",
    name: "po-epics",
    path: "/team/product-owner/epics",
  },
  { name: "create", path: "/stories/create" },
  { name: "backlog", path: "/stories/backlog" },
  {
    heading: "Ready vs blocked",
    name: "backlog-readiness",
    path: "/stories/backlog?view=readiness",
  },
  { name: "readiness", path: "/stories/readiness" },
  {
    heading: "Ready vs blocked",
    name: "po-readiness-legacy",
    path: "/product-owner/readiness",
  },
  {
    heading: "Coverage gaps",
    name: "po-coverage-legacy",
    path: "/product-owner/coverage",
  },
  { heading: "QA Review", name: "qa-review", path: "/stories/qa-review" },
  { heading: "Epics & main stories", name: "epics", path: "/work/stories/epics" },
  {
    heading: "COM-101 — Add mock API mode for admin demos",
    name: "story-detail",
    path: "/work/stories/epics/COM-101",
  },
  { name: "focus", path: "/product-owner/focus" },
  { name: "roadmap", path: "/product-owner/roadmap" },
  { name: "traceability", path: "/product-owner/traceability" },
  { name: "screenshots", path: "/screenshots" },
  { name: "portfolio", path: "/portfolio" },
  { name: "lead-detail", path: "/leads/lead-1" },
];

const KNOWN_OFFENDERS = new Set<string>([]);

async function expectNoHorizontalScroll(page: Page, routeName: string) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));

  if (scrollWidth > clientWidth && KNOWN_OFFENDERS.has(routeName)) {
    console.warn(
      `Known responsive overflow on ${routeName}: scrollWidth=${scrollWidth}, clientWidth=${clientWidth}`,
    );
    return;
  }

  expect(
    scrollWidth,
    `${routeName} has horizontal overflow: scrollWidth=${scrollWidth}, clientWidth=${clientWidth}`,
  ).toBeLessThanOrEqual(clientWidth);
}

for (const route of ROUTES) {
  test(`${route.name} has no horizontal scroll`, async ({ page }) => {
    await page.goto(route.path);
    await page.waitForSelector("#root *", { timeout: 15000 });
    if (route.heading) {
      await expect(
        page.getByRole("heading", { exact: true, name: route.heading }),
      ).toBeVisible();
    }
    if (route.name === "overview") {
      const activity = page.getByRole("region", {
        name: "Recently picked / finished",
      });
      await expect(activity.getByRole("heading")).toBeVisible({
        timeout: 15000,
      });
      await expect(
        activity.getByRole("group", {
          name: /COM-978.*Record pickup timestamps/,
        }),
      ).toBeVisible({ timeout: 15000 });
      await expect(
        activity.getByRole("group", { name: /COM-979/ }),
      ).toBeVisible();
    }
    await page.waitForTimeout(750);
    await expectNoHorizontalScroll(page, route.name);
  });
}

test("dashboard no longer renders the retired Active Work section", async ({
  page,
}) => {
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 812 });
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Active Work" }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Refresh Active Work" }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "View backlog", exact: true }),
    ).toHaveCount(0);
    await expectNoHorizontalScroll(
      page,
      `dashboard without active work at ${width}px`,
    );
  }
});

test("In Review panel fits mobile and desktop with accessible QA actions", async ({
  page,
}) => {
  const identifier = "COM-1118";
  await page.addInitScript((id) => {
    const fetchApi = window.fetch.bind(window);
    // Intercept these two calls before the demo service worker serves its fixtures.
    window.fetch = (input, init) => {
      const url = new URL(
        input instanceof Request ? input.url : input,
        location.href,
      );
      if (url.pathname === "/po/backlog") {
        return Promise.resolve(
          Response.json({
            items: [
              {
                identifier: id,
                title: "Reviewable story",
                state: "In Review",
                priority: 3,
                parent: null,
                labels: ["profile:admin"],
              },
            ],
          }),
        );
      }
      if (url.pathname === `/po/story/${id}/specs`) {
        return Promise.resolve(
          Response.json({
            identifier: id,
            acceptance_criteria: "Verify the saved acceptance criteria.",
            test_notes: "",
            copilot_prompt: "",
            blocked_by: [],
            test_evidence: [
              `https://example.com/ci/${"long-evidence-link-".repeat(8)}`,
            ],
          }),
        );
      }
      return fetchApi(input, init);
    };
  }, identifier);

  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 812 });
    await page.goto("/stories/backlog");
    await page
      .getByRole("button", { name: /COM-1118.*Reviewable story/ })
      .click();
    const review = page.getByRole("region", { name: "Quality Analyst review" });
    await expect(review).toBeVisible();
    for (const name of ["Sign off & mark Done", "Send back to In Progress"]) {
      const action = review.getByRole("button", { name });
      await expect(action).toBeVisible();
      expect((await action.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    }
    await expectNoHorizontalScroll(page, `In Review panel at ${width}px`);
  }
});

test("next story matches the backlog row at mobile and desktop widths", async ({
  page,
}) => {
  const pickReason =
    "Only unstarted Ready story; weighted by profile allocation; no sequencing conflict";
  await page.context().route("**/po/suggest-next", (route) =>
    route.fulfill({
      json: {
        recommendation: "Next story",
        pick_reason: pickReason,
        allocation_weighted: true,
        ready_only: true,
        sequencing_conflict: false,
        backlog: [
          {
            identifier: "COM-101",
            title: "Active story",
            priority: 1,
            epic: null,
          },
        ],
        focus_mapped: true,
      },
    }),
  );

  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 812 });
    await page.goto("/stories/create");
    const row = page.getByRole("listitem").filter({ hasText: "COM-101" });
    await expect(row.getByText("#1 next")).toBeVisible();
    await expect(row.getByText("In Progress", { exact: true })).toBeVisible();
    await expect(row.getByText(/Created/)).toBeVisible();
    await expect(
      row.getByRole("button", { name: "Pick this now" }),
    ).toBeVisible();
    await expect(row.getByRole("button", { name: "For later" })).toBeVisible();
    expect(
      await row.evaluate(
        (element) => getComputedStyle(element).backgroundColor,
      ),
    ).toBe("rgb(255, 255, 255)");
    await expect(row.getByText("Why this pick:")).toBeVisible();
    const trigger = row.getByRole("button", {
      name: `Show full pick reasoning: Why this pick: ${pickReason}`,
      exact: true,
    });
    await expect(trigger).toBeVisible();
    expect((await trigger.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    await trigger.click();
    await expect(
      row.getByRole("button", {
        name: `Hide full pick reasoning: Why this pick: ${pickReason}`,
        exact: true,
      }),
    ).toHaveAttribute("aria-expanded", "true");
    const reasoning = row.getByRole("region", { name: "Full pick reasoning" });
    await expect(reasoning).toBeVisible();
    await expect(reasoning).toContainText("Next story");
    await expectNoHorizontalScroll(page, `next story at ${width}px`);
  }
});

test("product-owner overview capture panel has no overflow and an accessible create button target at 375px", async ({
  page,
}) => {
  await page.goto("/team/product-owner/overview");
  await expect(
    page.getByRole("heading", { name: "Capture & suggestions" }),
  ).toBeVisible({ timeout: 15000 });
  const create = page
    .getByRole("button", { name: /Create story from suggestion:/ })
    .first();
  await expect(create).toBeVisible({ timeout: 15000 });
  await expectNoHorizontalScroll(page, "overview capture panel");

  const target = await create.boundingBox();
  expect(target?.width).toBeGreaterThanOrEqual(44);
  expect(target?.height).toBeGreaterThanOrEqual(44);
});

test("Stories navigation matches the tool tabs", async ({ page }) => {
  for (const width of [320, 375, 1440]) {
    await page.setViewportSize({ width, height: 812 });
    await page.goto("/stories/create");
    const navigation = page.getByRole("navigation", {
      name: "Story pages",
    });
    const tools = page.getByRole("tablist", { name: "Product owner tools" });
    const activeLink = navigation.getByRole("link", { name: "Create Story" });
    const activeTab = tools.getByRole("tab", { name: "Next story" });

    await expect(activeLink).toHaveAttribute("aria-current", "page");
    const styles = async (locator: typeof navigation) =>
      locator.evaluate((element) => {
        const style = getComputedStyle(element);
        return {
          background: style.backgroundColor,
          border: style.borderWidth,
          color: style.color,
          minHeight: style.minHeight,
          padding: style.padding,
        };
      });

    const navigationStyles = await styles(navigation);
    expect(navigationStyles.background).toBe("rgb(255, 255, 255)");
    expect(navigationStyles).toEqual(await styles(tools));
    expect(await styles(activeLink)).toEqual(await styles(activeTab));
    const linkHeight = (await activeLink.boundingBox())?.height;
    for (const tab of await tools.getByRole("tab").all()) {
      expect((await tab.boundingBox())?.height).toBe(linkHeight);
    }
    const proposedStory = tools.getByRole("tab", { name: "Proposed story" });
    const labelLines = await proposedStory.evaluate((element) => {
      const label = Array.from(element.childNodes).find(
        (node) => node.nodeType === Node.TEXT_NODE,
      );
      if (!label) throw new Error("Proposed story label not found");
      const range = document.createRange();
      range.selectNodeContents(label);
      return range.getClientRects().length;
    });
    expect(labelLines).toBe(1);
    expect(
      await proposedStory.evaluate(
        (element) => element.scrollWidth <= element.clientWidth,
      ),
    ).toBe(true);
    await expectNoHorizontalScroll(page, `Stories tabs at ${width}px`);
  }
});

test("BacklogPage top-20 rows with long titles have no horizontal scroll at 375px", async ({
  page,
}) => {
  const longTitle = "OverflowProneTitle".repeat(20);
  const rankedItems = Array.from({ length: 20 }, (_, index) => ({
    identifier: `COM-${101 + index}`,
    title: `${longTitle} ${index}`,
    priority: 1,
    epic: null,
  }));
  const backlogItems = rankedItems.map(({ identifier, title }) => ({
    identifier,
    title,
    state: "Todo",
    priority: 3,
    parent: null,
    labels: ["profile:admin"],
  }));
  await page.addInitScript(
    (fixtures: {
      backlog: typeof backlogItems;
      ranked: typeof rankedItems;
    }) => {
      const fetchApi = window.fetch.bind(window);
      window.fetch = async (input, init) => {
        const { pathname } = new URL(
          input instanceof Request ? input.url : input,
          location.href,
        );
        if (pathname === "/po/backlog") {
          return Response.json({ items: fixtures.backlog });
        }
        if (pathname === "/po/suggest-next") {
          return Response.json({
            recommendation: "Pick COM-101 next",
            backlog: fixtures.ranked,
            focus_mapped: true,
            total_available: 20,
            backlog_truncated: false,
          });
        }
        return fetchApi(input, init);
      };
    },
    { backlog: backlogItems, ranked: rankedItems },
  );

  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/stories/backlog");
  await expect(
    page.getByRole("heading", { name: "Backlog", exact: true, level: 1 }),
  ).toBeVisible();
  const firstRow = page.locator('[data-story-id="COM-101"]');
  await expect(firstRow.getByText("#1 next", { exact: true })).toBeVisible();
  await expect(
    firstRow.getByText(`${longTitle} 0`, { exact: true }),
  ).toBeVisible();
  expect(page.viewportSize()?.width).toBe(375);

  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(
    scrollWidth,
    `BacklogPage has horizontal overflow at 375px: ` +
      `scrollWidth=${scrollWidth}, clientWidth=${clientWidth}`,
  ).toBeLessThanOrEqual(clientWidth);
});

test("grooming route has no horizontal overflow at 375px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/stories/grooming");
  await expect(
    page.getByRole("heading", { name: "Grooming", exact: true }),
  ).toBeVisible();

  expect(page.viewportSize()?.width, "Expected a 375px viewport").toBe(375);

  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(
    scrollWidth,
    `/stories/grooming overflows at 375px: scrollWidth=${scrollWidth}, clientWidth=${clientWidth}`,
  ).toBeLessThanOrEqual(clientWidth);
});

test("COM-7056 lifecycle fix buttons fit the mobile story detail page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.addInitScript(() => {
    const fetchApi = window.fetch.bind(window);
    const story = {
      identifier: "COM-7056",
      title: "Lifecycle detail responsive check",
      state: "In Review",
      priority: 3,
      parent: null,
      created_by: "elara",
      labels: ["profile:admin"],
      description: "No acceptance criteria section here.",
    };

    window.fetch = async (input, init) => {
      const { pathname } = new URL(
        input instanceof Request ? input.url : input,
        location.href,
      );
      if (pathname === "/po/backlog") {
        return Response.json({ items: [story] });
      }
      if (pathname === "/po/story/COM-7056/specs") {
        return Response.json({
          identifier: story.identifier,
          acceptance_criteria: "",
          test_notes: "",
          copilot_prompt: "",
          blocked_by: [],
          test_evidence: [],
          started_at: null,
          completed_at: null,
        });
      }
      return fetchApi(input, init);
    };
  });

  await page.goto("/work/stories/epics/COM-7056");

  const lifecycle = page.getByRole("region", { name: "Lifecycle v2" });
  await expect(lifecycle).toBeVisible();
  await expect(
    lifecycle.getByText("3 of 6 gates passing", { exact: true }),
  ).toBeVisible();

  const fixButtons = await lifecycle.getByRole("button").all();
  expect(
    fixButtons.length,
    "Expected at least one lifecycle fix button",
  ).toBeGreaterThanOrEqual(1);
  for (const button of fixButtons) {
    const target = await button.boundingBox();
    expect(target?.width).toBeGreaterThanOrEqual(44);
    expect(target?.height).toBeGreaterThanOrEqual(44);
  }

  await expect(
    page.getByRole("heading", { name: "Story specs" }),
  ).toBeVisible();
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(
    scrollWidth,
    `/work/stories/epics/COM-7056 overflows at 375px: scrollWidth=${scrollWidth}, clientWidth=${clientWidth}`,
  ).toBeLessThanOrEqual(clientWidth);
});

test("COM-7062 backlog filtered empty state fits 375px with a 44px Clear filters target", async ({
  page,
}) => {
  await page.setViewportSize({ height: 812, width: 375 });
  await page.addInitScript(() => {
    const fetchApi = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const { pathname } = new URL(
        input instanceof Request ? input.url : input,
        location.href,
      );
      if (pathname === "/po/backlog") {
        return Response.json({
          items: [
            {
              assignee: null,
              description: "Story used to verify filtered empty state layout.",
              identifier: "COM-7062",
              labels: ["profile:admin"],
              parent: null,
              priority: 3,
              state: "Backlog",
              title: "Filtered empty state responsive check",
              url: null,
            },
          ],
        });
      }
      return fetchApi(input, init);
    };
  });

  await page.goto("/stories/backlog");
  const search = page.getByRole("textbox", { name: "Search tickets" });
  await expect(search).toBeVisible({ timeout: 15000 });
  await search.fill(`no-such-story-filter-${"zzzzzzzzzz".repeat(8)}`);

  const emptyNote = page.getByRole("status").filter({
    hasText: "No stories match the current filter.",
  });
  await expect(emptyNote).toBeVisible();
  const clearFilters = emptyNote.getByRole("button", { name: "Clear filters" });
  await expect(clearFilters).toBeVisible();
  const target = await clearFilters.boundingBox();
  expect(target?.width).toBeGreaterThanOrEqual(44);
  expect(target?.height).toBeGreaterThanOrEqual(44);

  const { clientWidth, scrollWidth } = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(
    scrollWidth,
    `COM-7062 filtered empty state overflows at 375px: scrollWidth=${scrollWidth}, clientWidth=${clientWidth}`,
  ).toBeLessThanOrEqual(clientWidth);

  await clearFilters.click();
  await expect(page.locator('[data-story-id="COM-7062"]')).toBeVisible();
});

test("COM-1135 epics Plan/Dependency toggle fits 375px with 44px tabs", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/team/product-owner/epics");
  await page.waitForSelector("#root *", { timeout: 15000 });

  await expect(
    page.getByRole("heading", { name: "Epics", exact: true }),
  ).toBeVisible();
  const tabs = page.getByRole("tablist", { name: "Epic views" });
  const plan = tabs.getByRole("tab", { name: "Plan" });
  const dependency = tabs.getByRole("tab", { name: "Dependency" });

  await expect(plan).toHaveAttribute("aria-selected", "true");
  const planTarget = await plan.boundingBox();
  expect(planTarget?.height).toBeGreaterThanOrEqual(44);
  expect(planTarget?.width).toBeGreaterThanOrEqual(44);

  await dependency.click();
  await expect(dependency).toHaveAttribute("aria-selected", "true");
  const dependencyTarget = await dependency.boundingBox();
  expect(dependencyTarget?.height).toBeGreaterThanOrEqual(44);
  expect(dependencyTarget?.width).toBeGreaterThanOrEqual(44);
  await expect(
    page.getByRole("tabpanel", { name: "Dependency" }),
  ).toBeVisible();
  await expect(page.getByText("Dependency sequencing")).toBeVisible();

  const { clientWidth, scrollWidth } = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(
    scrollWidth,
    `COM-1135 epics screen overflows at 375px: scrollWidth=${scrollWidth}, clientWidth=${clientWidth}`,
  ).toBeLessThanOrEqual(clientWidth);

  await plan.click();
  await expect(plan).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel", { name: "Plan" })).toBeVisible();
});
