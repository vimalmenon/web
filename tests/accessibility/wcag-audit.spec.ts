import fs from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { test, type Page } from "playwright/test";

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
  { name: "leads", path: "/leads" },
  { name: "messages", path: "/work/messages" },
  { name: "analytics", path: "/analytics" },
];

const REPORT_PATH = path.resolve("reports/accessibility/wcag-audit.json");

type RuntimeChecks = {
  positiveTabindex: Array<{ selector: string; tabindex: number }>;
  focusableAriaHidden: string[];
  interactiveWithoutName: Array<{ role: string; selector: string }>;
};

async function collectRuntimeChecks(page: Page): Promise<RuntimeChecks> {
  return page.evaluate(() => {
    const selectorFor = (element: Element): string => {
      const tag = element.localName;
      const id = element.getAttribute("id");
      if (id) return `${tag}#${id}`;
      const className = element
        .getAttribute("class")
        ?.split(/\s+/)
        .filter(Boolean)
        .slice(0, 3)
        .join(".");
      const text = element.textContent?.trim().slice(0, 30);
      return `${tag}${className ? `.${className}` : ""}${text ? `[${text}]` : ""}`;
    };

    const positiveTabindex = Array.from(document.querySelectorAll("[tabindex]"))
      .map((element) => ({
        selector: selectorFor(element),
        tabindex: Number(element.getAttribute("tabindex")),
      }))
      .filter(({ tabindex }) => Number.isFinite(tabindex) && tabindex > 0);

    const focusable = Array.from(
      document.querySelectorAll(
        'a[href], button, input:not([type="hidden"]), select, textarea, summary, [tabindex]',
      ),
    ).filter((element) => {
      if (element.hasAttribute("disabled")) return false;
      if (element.closest("[inert]")) return false;
      const tabindex = element.getAttribute("tabindex");
      if (tabindex !== null && Number(tabindex) < 0) return false;
      if ((element as HTMLElement).tabIndex < 0) return false;
      return element.checkVisibility
        ? element.checkVisibility({ visibilityProperty: true })
        : true;
    });
    const focusableAriaHidden = focusable
      .filter((element) => element.closest('[aria-hidden="true"]'))
      .map(selectorFor)
      .slice(0, 20);

    const interactiveWithoutName = focusable
      .filter((element) => {
        const label = element.getAttribute("aria-label")?.trim();
        const labelledBy = element.getAttribute("aria-labelledby")?.trim();
        const title = element.getAttribute("title")?.trim();
        const text = element.textContent?.replace(/\s+/g, "").trim();
        return !label && !labelledBy && !title && !text;
      })
      .map((element) => ({
        role: element.getAttribute("role") ?? element.localName,
        selector: selectorFor(element),
      }));

    return { positiveTabindex, focusableAriaHidden, interactiveWithoutName };
  });
}

test("runs the WCAG 2.1 AA audit across admin routes and writes a report", async ({
  page,
}) => {
  test.setTimeout(300_000);
  const routes = [];

  for (const route of ADMIN_ROUTES) {
    console.log(`Auditing ${route.name} (${route.path})`);
    await page.goto(route.path);
    await page.waitForSelector("#root *", { timeout: 15000 });
    await page.waitForTimeout(600);

    const axeResults = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    const runtimeChecks = await collectRuntimeChecks(page);

    routes.push({
      name: route.name,
      path: route.path,
      violations: axeResults.violations.map((violation) => ({
        id: violation.id,
        impact: violation.impact ?? "minor",
        help: violation.help,
        helpUrl: violation.helpUrl,
        description: violation.description,
        tags: violation.tags,
        nodes: violation.nodes.map((node) => ({
          target: node.target,
          failureSummary: node.failureSummary ?? "",
          html: node.html.slice(0, 500),
        })),
      })),
      passes: axeResults.passes.length,
      incomplete: axeResults.incomplete.map((item) => ({
        id: item.id,
        impact: item.impact ?? "minor",
        help: item.help,
        nodes: item.nodes.length,
      })),
      runtimeChecks,
    });
  }

  const report = {
    generatedAt: new Date().toISOString(),
    standard: "WCAG 2.1 AA",
    axeTags: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
    contrastThresholds: { largeText: "3:1", normalText: "4.5:1" },
    routeCount: routes.length,
    routes,
  };

  fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
  fs.writeFileSync(REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`);

  const violationCount = routes.reduce(
    (total, route) => total + route.violations.length,
    0,
  );
  console.log(
    `WCAG 2.1 AA audit: ${routes.length} routes, ${violationCount} violation rule(s) across routes; report at ${REPORT_PATH}`,
  );
});
