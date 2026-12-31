import { expect, test, type Page, type TestInfo } from "playwright/test";

const AGENT_ID = "sophia";
const AGENT_NAME = "Ask Sophia";
const AGENT_ROLE = "Knowledge Assistant";

type MockAgent = {
  id: string;
  name: string;
  role: string;
  reports_to: string | null;
  responsibilities: string[];
  capabilities: string[];
  services: unknown[];
};

const MOCK_AGENTS: MockAgent[] = [
  {
    id: AGENT_ID,
    name: AGENT_NAME,
    role: AGENT_ROLE,
    reports_to: null,
    responsibilities: ["Route requests to the right specialist"],
    capabilities: ["Understand user intent"],
    services: [],
  },
];

async function installAgentFixture(page: Page) {
  await page.addInitScript(
    ({ agents, agentName, agentRole }) => {
      const originalFetch = window.fetch.bind(window);
      const json = (body: unknown) =>
        new Response(JSON.stringify(body), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });

      window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
        const url =
          typeof input === "string"
            ? input
            : input instanceof Request
              ? input.url
              : input.toString();

        if (url.includes("/telemetry")) {
          return json({ ok: true });
        }
        if (url.includes("/api/v1/events")) {
          return json({ ok: true });
        }
        if (url.includes("/leads/stage-count")) {
          return json({ stages: [] });
        }
        if (url.includes("/po/backlog")) {
          return json({ items: [], main_stories: [] });
        }
        if (url.includes("/audit")) {
          return json({ items: [] });
        }
        if (url.includes("/api/v1/agent-skills/")) {
          return json({
            agent_id: "sophia",
            profile_id: "admin",
            profile: "admin",
            created: [],
            enhanced: {},
            shared: [],
            inherited: [],
            counts: { created: 0, enhanced: 0, shared: 0, inherited: 0 },
            kill_switch: {},
          });
        }
        if (url.includes("/api/v1/agent-objectives/")) {
          return json({
            agent_id: "sophia",
            role_id: "sophia",
            agent_name: agentName,
            role: agentRole,
            profile: "admin",
            profile_id: "admin",
            source: "role_default",
            objectives: [],
            items: [],
            responsibilities: ["Route requests to the right specialist"],
          });
        }
        if (url.includes("/api/v1/agent-outcomes/")) {
          return json({ items: [] });
        }
        if (url.includes("/api/v1/agent-lessons/")) {
          return json({ agent_id: "sophia", items: [] });
        }
        if (url.includes("/api/v1/agent-self-improvement/summary")) {
          return json({
            generated_at: "2026-12-29T00:00:00+00:00",
            history_days: 30,
            lesson_cap: 20,
            agent_count: 0,
            agents: [],
            digest_job: {
              last_run_at: null,
              last_status: "unknown",
              last_success_at: null,
              last_error: "",
              stale: false,
              stale_hours: 0,
            },
            alerts: [],
            errors: [],
          });
        }
        if (url.includes("/api/v1/agent-self-improvement/trends")) {
          return json({
            generated_at: "2026-12-29T00:00:00+00:00",
            range: "weeks",
            bucket_unit: "week",
            period_count: 12,
            profile: null,
            enabled_agents: [],
            agent_count: 0,
            total: 0,
            items: [],
            errors: [],
          });
        }
        if (url.includes("/agents")) {
          return json({ items: agents });
        }
        return originalFetch(input, init);
      };
    },
    { agents: MOCK_AGENTS, agentName: AGENT_NAME, agentRole: AGENT_ROLE },
  );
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

test("navigates from home to an agent detail page with no console errors", async ({
  page,
}, testInfo) => {
  const consoleErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => consoleErrors.push(error.message));

  await installAgentFixture(page);

  // 1. Start from home page
  await page.goto("/");
  await page.waitForSelector("#root *", { timeout: 15000 });
  await expect(page).toHaveURL(/\/$/);
  await snap(page, testInfo, "01-home");

  // 2. Navigate to agents page via the sidebar
  const sections = page.getByRole("navigation", { name: "Sections" });
  await sections.getByRole("link", { name: "AI Team", exact: true }).click();
  await expect(page).toHaveURL(/\/agents$/);
  await expect(
    page.getByRole("heading", { name: "AI Team", level: 1 }),
  ).toBeVisible();
  await snap(page, testInfo, "02-agents-list");

  // 3. Click on an agent
  const agentCard = page.getByRole("link", { name: new RegExp(AGENT_NAME) });
  await expect(agentCard).toBeVisible();
  await agentCard.click();
  await expect(page).toHaveURL(new RegExp(`/agents/${AGENT_ID}$`));

  // 4. Verify agent detail loads correctly
  await expect(
    page.getByRole("heading", { name: AGENT_NAME, level: 1 }),
  ).toBeVisible();
  await expect(
    page.getByText(AGENT_ROLE, { exact: true }).first(),
  ).toBeVisible();

  // Verify breadcrumb
  const breadcrumb = page.getByRole("navigation", { name: "Breadcrumb" });
  await expect(breadcrumb).toHaveCount(1);
  await expect(breadcrumb.getByRole("listitem")).toHaveText([
    "AI Team",
    AGENT_NAME,
  ]);
  await expect(
    breadcrumb.getByRole("link", { name: "AI Team" }),
  ).toHaveAttribute("href", "/agents");
  await snap(page, testInfo, "03-agent-detail");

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
