import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parse } from "@babel/parser";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const PAGES = "apps/admin/src/pages";
const FIXTURE = "tests/page-shell/fixtures/missing-page-shell.tsx";

// Remove entries as pages migrate; do not add new pages here.
const LEGACY_PAGE_ALLOWLIST = new Set([
  "apps/admin/src/pages/About.tsx",
  "apps/admin/src/pages/AboutPage.tsx",
  "apps/admin/src/pages/AgentDetail.tsx",
  "apps/admin/src/pages/Agents.tsx",
  "apps/admin/src/pages/AlertsPage.tsx",
  "apps/admin/src/pages/Analytics.tsx",
  "apps/admin/src/pages/AnomaliesPage.tsx",
  "apps/admin/src/pages/AskPage.tsx",
  "apps/admin/src/pages/BacklogPage.tsx",
  "apps/admin/src/pages/BackupsPage.tsx",
  "apps/admin/src/pages/BlogWriterPage.tsx",
  "apps/admin/src/pages/CodeAnalystPage.tsx",
  "apps/admin/src/pages/CoverageGapsPage.tsx",
  "apps/admin/src/pages/CreateStoryPage.tsx",
  "apps/admin/src/pages/DashboardPage.tsx",
  "apps/admin/src/pages/Epics.tsx",
  "apps/admin/src/pages/FeaturesPage.tsx",
  "apps/admin/src/pages/GroomingPage.tsx",
  "apps/admin/src/pages/KnowledgeHubPage.tsx",
  "apps/admin/src/pages/LeadDetailPage.tsx",
  "apps/admin/src/pages/LogExplorerPage.tsx",
  "apps/admin/src/pages/MessageDetailPage.tsx",
  "apps/admin/src/pages/MetricsDashboardPage.tsx",
  "apps/admin/src/pages/ObservabilityHubPage.tsx",
  "apps/admin/src/pages/OraclePage.tsx",
  "apps/admin/src/pages/PoOverviewPage.tsx",
  "apps/admin/src/pages/QAPage.tsx",
  "apps/admin/src/pages/ReadinessPage.tsx",
  "apps/admin/src/pages/ReleaseNotesPage.tsx",
  "apps/admin/src/pages/RetroPage.tsx",
  "apps/admin/src/pages/RoadmapPage.tsx",
  "apps/admin/src/pages/SchedulesPage.tsx",
  "apps/admin/src/pages/ScreenshotsPage.tsx",
  "apps/admin/src/pages/ScriptWriterPage.tsx",
  "apps/admin/src/pages/SecretsPage.tsx",
  "apps/admin/src/pages/ServicesOverviewPage.tsx",
  "apps/admin/src/pages/SiteSuggestionsPage.tsx",
  "apps/admin/src/pages/SophiaQAPage.tsx",
  "apps/admin/src/pages/StoriesGroomingPage.tsx",
  "apps/admin/src/pages/StoryDetailPage.tsx",
  "apps/admin/src/pages/StoryEpicsPage.tsx",
  "apps/admin/src/pages/StoryQaReviewQueuePage.tsx",
  "apps/admin/src/pages/SystemArchitecturePage.tsx",
  "apps/admin/src/pages/TraceabilityPage.tsx",
  "apps/admin/src/pages/UserActivityPage.tsx",
  "apps/admin/src/pages/WikiPage.tsx",
  "apps/admin/src/pages/product-owner/EpicsPage.tsx",
]);

function* openingElements(node) {
  if (!node?.type) return;
  if (node.type === "JSXOpeningElement") yield node;
  for (const child of Object.values(node).flat()) {
    yield* openingElements(child);
  }
}

export function lintPage(source, file, { ignoreAllowlist = false } = {}) {
  const ast = parse(source, {
    plugins: ["typescript", "jsx"],
    sourceFilename: file,
    sourceType: "module",
  });
  const violations = [];
  const report = (line, message) =>
    violations.push(`${file}:${line}  ${message}`);
  let hasShell = false;

  for (const { attributes, loc, name } of openingElements(ast)) {
    if (name.type !== "JSXIdentifier") continue;
    if (name.name === "AdminPageShell" || name.name === "PageShell") {
      hasShell = true;
      if (
        !attributes.some(
          (attr) =>
            attr.type === "JSXAttribute" &&
            attr.name.name === "relatedLinks" &&
            attr.value !== null,
        )
      ) {
        report(loc.start.line, `<${name.name}> requires relatedLinks=`);
      }
    } else if (name.name === "PageHeader" || name.name === "RelatedLinks") {
      report(loc.start.line, `Use AdminPageShell instead of <${name.name}>`);
    }
  }

  if (!hasShell) {
    if (!ignoreAllowlist && LEGACY_PAGE_ALLOWLIST.has(file)) return [];
    if (!violations.length) {
      report(1, "Render AdminPageShell or PageShell with relatedLinks=");
    }
  }
  return violations;
}

function run() {
  const check = (file, options) =>
    lintPage(readFileSync(join(ROOT, file), "utf8"), file, options);

  if (process.argv.includes("--selfcheck")) {
    if (!existsSync(join(ROOT, FIXTURE))) {
      console.error(`Page shell lint self-check: missing fixture ${FIXTURE}`);
      return 1;
    }
    if (!check(FIXTURE, { ignoreAllowlist: true }).length) {
      console.error(`Page shell lint self-check: ${FIXTURE} was not flagged`);
      return 1;
    }
    console.log("Page shell lint self-check: OK");
    return 0;
  }

  const files = readdirSync(join(ROOT, PAGES), {
    recursive: true,
    withFileTypes: true,
  })
    .filter(
      (entry) =>
        entry.isFile() &&
        entry.name.endsWith(".tsx") &&
        !/\.(test|spec)\.tsx$/.test(entry.name),
    )
    .map((entry) =>
      relative(ROOT, join(entry.parentPath, entry.name)).split(sep).join("/"),
    )
    .sort();
  const violations = files.flatMap((file) => check(file));
  for (const violation of violations) console.log(violation);
  console.log(`Page shell lint: ${violations.length} violation(s)`);
  return violations.length ? 1 : 0;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  process.exitCode = run();
}
