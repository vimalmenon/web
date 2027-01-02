import { expect, type Locator, type Page, test } from "playwright/test";

test.use({ viewport: { height: 900, width: 375 } });

const ADMIN_ROUTES = [
  { name: "dashboard", path: "/" },
  { name: "stories backlog", path: "/stories/backlog" },
  { name: "grooming", path: "/stories/grooming" },
  { name: "epics", path: "/work/stories/epics" },
  { name: "readiness", path: "/stories/readiness" },
  { name: "oracle", path: "/team/oracle" },
  { name: "agents", path: "/agents" },
  { name: "seo", path: "/team/seo-agent" },
  { name: "quality analyst", path: "/team/quality-analyst" },
  { name: "content strategy", path: "/content-strategy" },
  { name: "features", path: "/features" },
  { hasTable: true, name: "leads", path: "/leads" },
  { name: "messages", path: "/work/messages" },
  { name: "analytics", path: "/analytics" },
];

async function openRoute(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await page.waitForSelector("#root *", { timeout: 15000 });
  await expect(page.locator("main h1")).toBeVisible();
  await page.waitForTimeout(600);
}

async function expectNoHorizontalOverflow(
  page: Page,
  context: string,
): Promise<void> {
  const { clientWidth, offenders, scrollWidth } = await page.evaluate(() => {
    const { clientWidth, scrollWidth } = document.documentElement;
    const offenders = Array.from(document.querySelectorAll("main *"))
      .filter((element) => {
        if (
          element.closest(".sr-only") ||
          !element.checkVisibility({ visibilityProperty: true })
        ) {
          return false;
        }
        const rect = element.getBoundingClientRect();
        if (rect.right <= clientWidth + 1 && rect.left >= -1) return false;

        for (
          let parent = element.parentElement;
          parent;
          parent = parent.parentElement
        ) {
          if (
            ["auto", "scroll", "hidden"].includes(
              getComputedStyle(parent).overflowX,
            )
          ) {
            return false;
          }
          if (parent === document.body) break;
        }
        return true;
      })
      .map((element) => ({
        class: element.getAttribute("class")?.slice(0, 100),
        tag: element.localName,
        text: element.textContent?.trim().slice(0, 60),
      }));
    return { clientWidth, offenders, scrollWidth };
  });

  expect(
    scrollWidth,
    `${context}: scrollWidth=${scrollWidth}, clientWidth=${clientWidth}`,
  ).toBeLessThanOrEqual(clientWidth);
  expect(offenders, `${context}: uncontained overflow in main`).toEqual([]);
}

async function expectBoundedTable(
  table: Locator,
  context: string,
  probeScroll: boolean,
): Promise<void> {
  const bounds = await table.evaluate((element, probeScroll) => {
    const scroller = element.closest(".overflow-x-auto");
    if (!scroller) throw new Error("Table has no overflow-x-auto ancestor");

    const viewportWidth = document.documentElement.clientWidth;
    const result = {
      canScrollWideTable: false,
      overflowX: getComputedStyle(scroller).overflowX,
      scrollerWidth: scroller.getBoundingClientRect().width,
      viewportWidth,
    };

    if (probeScroll) {
      // Exercise the scroll boundary even when fixture columns fit.
      const originalStyle = element.style.minWidth;
      element.style.minWidth = `${viewportWidth + 100}px`;
      scroller.scrollLeft = 100;
      result.canScrollWideTable =
        element.getBoundingClientRect().width > scroller.clientWidth &&
        scroller.scrollLeft > 0 &&
        document.documentElement.scrollWidth <= viewportWidth;
      scroller.scrollLeft = 0;
      element.style.minWidth = originalStyle;
    }
    return result;
  }, probeScroll);

  expect(bounds.overflowX, context).toMatch(/^(auto|scroll)$/);
  expect(bounds.scrollerWidth, context).toBeLessThanOrEqual(
    bounds.viewportWidth,
  );
  if (probeScroll) expect(bounds.canScrollWideTable, context).toBe(true);
}

for (const route of ADMIN_ROUTES) {
  test(`${route.name} fits mobile, tablet, and desktop`, async ({ page }) => {
    for (const width of [375, 768, 1280]) {
      const context = `${route.path} at ${width}px`;
      await page.setViewportSize({ height: 900, width });
      await openRoute(page, route.path);

      if (route.hasTable) {
        const tables = page.locator("main table");
        await expect(tables.first()).toBeVisible();
        for (const table of await tables.all()) {
          await expectBoundedTable(table, context, width === 375);
        }
      }

      await expectNoHorizontalOverflow(page, context);
    }
  });
}

test("org chart keeps compact connected levels in a tall scrollable canvas", async ({
  page,
}) => {
  for (const width of [375, 1280]) {
    await page.setViewportSize({ height: 900, width });
    await page.goto("/agents?tab=org-chart");
    const chart = page.locator(".org-chart-container");
    await expect(
      chart.getByRole("link", { name: "Oracle View details" }),
    ).toBeVisible();
    await expect(chart.locator("p")).toHaveCount(0);
    const frame = await chart.locator(".oc-grid-frame").boundingBox();
    const root = await chart.locator("#oracle").boundingBox();
    const child = await chart.locator("#product-owner").boundingBox();
    if (!frame || !root || !child) throw new Error("Org chart did not render");
    expect(frame.height).toBeGreaterThanOrEqual(448);
    expect(root.x).toBeGreaterThanOrEqual(frame.x);
    expect(root.x + root.width).toBeLessThanOrEqual(frame.x + frame.width);
    expect(root.width).toBeLessThanOrEqual(210);
    expect(child.y - root.y - root.height).toBeGreaterThanOrEqual(20);
    await expectNoHorizontalOverflow(page, `Org chart at ${width}px`);
  }
});

test("messages table uses a bounded horizontal scroll container at 375px", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const fetchApi = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const request = input instanceof Request ? input : undefined;
      const { pathname } = new URL(
        request?.url ?? String(input),
        location.href,
      );
      const method = init?.method ?? request?.method ?? "GET";
      if (method.toUpperCase() === "GET" && pathname.endsWith("/messages")) {
        return Response.json({
          messages: [
            {
              created_at: "2026-12-19T08:00:00Z",
              email: "long-email-address@example.com",
              id: "msg-1",
              message: "Body",
              name: "A very long sender name for responsive testing",
              read: false,
              subject:
                "A very long message subject that must stay inside the bounded table scroller without widening the page",
            },
          ],
        });
      }
      return fetchApi(input, init);
    };
  });

  await openRoute(page, "/work/messages");
  const table = page.locator("main table");
  await expect(table).toBeVisible();
  await expect(
    table.getByRole("cell", { name: "long-email-address@example.com" }),
  ).toBeVisible();
  const context = "/work/messages at 375px with a populated inbox";
  await expectBoundedTable(table, context, true);
  await expectNoHorizontalOverflow(page, context);
});

test("dashboard and backlog wrap long titles and badges at 375px", async ({
  page,
}) => {
  for (const path of ["/", "/stories/backlog"]) {
    await openRoute(page, path);
    if (path === "/stories/backlog") {
      await page
        .getByRole("button", { exact: true, name: "New story" })
        .click();
    }
    const card = page.locator("main .rounded-card:visible").first();
    if (!(await card.count())) continue;

    const title =
      path === "/"
        ? page.locator("main a.rounded-card h4:visible").first()
        : page.getByRole("heading", { level: 3, name: "Intake a new story" });
    const badge = page
      .locator(
        "main .rounded-card span.inline-flex.rounded-full.shrink-0:visible",
      )
      .first();
    for (const [label, target] of [
      ["title", title],
      ["badge", badge],
    ] as const) {
      await expect(target).toBeVisible();
      const lines = await target.evaluate((element) => {
        const token = document.createTextNode(
          ` ${"AVeryLongUnbrokenAdminStoryTitleAndBadgeTokenWithoutAnySpaces".repeat(8)}`,
        );
        element.append(token);
        const range = document.createRange();
        range.selectNodeContents(token);
        return range.getClientRects().length;
      });
      expect(
        lines,
        `${path} ${label} should wrap instead of clipping`,
      ).toBeGreaterThan(1);
    }
    await expectNoHorizontalOverflow(page, `${path} at 375px with long text`);
  }
});
