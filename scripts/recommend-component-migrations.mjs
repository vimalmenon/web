#!/usr/bin/env node

/**
 * Component Migration Recommender (COM-14)
 *
 * Identifies custom components that can be replaced with shadcn/ui or other
 * established libraries. Compares custom components against shadcn equivalents,
 * computes similarity scores, prioritizes by usage frequency, and generates
 * migration stories with effort estimates.
 */

import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT = path.join(__dirname, "..");
const COMPONENTS_DIR = path.join(ROOT, "apps/admin/src/components");
const SRC_DIR = path.join(ROOT, "apps/admin/src");
const OUTPUT_FILE = path.join(
  ROOT,
  "docs/component-migration-recommendations.json",
);

// Known shadcn/ui components (name -> shadcn package/primitive hints)
const SHADCN_CATALOG = {
  Accordion: { package: "@radix-ui/react-accordion", category: "disclosure" },
  Alert: { package: null, category: "feedback" },
  AlertDialog: { package: "@radix-ui/react-alert-dialog", category: "overlay" },
  AspectRatio: { package: "@radix-ui/react-aspect-ratio", category: "layout" },
  Avatar: { package: "@radix-ui/react-avatar", category: "display" },
  Badge: { package: null, category: "display" },
  Breadcrumb: { package: "@radix-ui/react-slot", category: "navigation" },
  Button: { package: "@radix-ui/react-slot", category: "action" },
  Calendar: { package: "react-day-picker", category: "date" },
  Card: { package: null, category: "layout" },
  Carousel: { package: "embla-carousel-react", category: "display" },
  Checkbox: { package: "@radix-ui/react-checkbox", category: "form" },
  Collapsible: {
    package: "@radix-ui/react-collapsible",
    category: "disclosure",
  },
  Command: { package: "cmdk", category: "overlay" },
  ContextMenu: { package: "@radix-ui/react-context-menu", category: "overlay" },
  DataTable: { package: "@tanstack/react-table", category: "data" },
  DatePicker: { package: "react-day-picker", category: "date" },
  Dialog: { package: "@radix-ui/react-dialog", category: "overlay" },
  Drawer: { package: "vaul", category: "overlay" },
  DropdownMenu: {
    package: "@radix-ui/react-dropdown-menu",
    category: "overlay",
  },
  Form: { package: "react-hook-form", category: "form" },
  HoverCard: { package: "@radix-ui/react-hover-card", category: "overlay" },
  Input: { package: null, category: "form" },
  InputOTP: { package: "input-otp", category: "form" },
  Label: { package: "@radix-ui/react-label", category: "form" },
  Menubar: { package: "@radix-ui/react-menubar", category: "navigation" },
  NavigationMenu: {
    package: "@radix-ui/react-navigation-menu",
    category: "navigation",
  },
  Pagination: { package: null, category: "navigation" },
  Popover: { package: "@radix-ui/react-popover", category: "overlay" },
  Progress: { package: "@radix-ui/react-progress", category: "feedback" },
  RadioGroup: { package: "@radix-ui/react-radio-group", category: "form" },
  Resizable: { package: "react-resizable-panels", category: "layout" },
  ScrollArea: { package: "@radix-ui/react-scroll-area", category: "layout" },
  Select: { package: "@radix-ui/react-select", category: "form" },
  Separator: { package: "@radix-ui/react-separator", category: "layout" },
  Sheet: { package: "@radix-ui/react-dialog", category: "overlay" },
  Skeleton: { package: null, category: "feedback" },
  Slider: { package: "@radix-ui/react-slider", category: "form" },
  Sonner: { package: "sonner", category: "feedback" },
  Switch: { package: "@radix-ui/react-switch", category: "form" },
  Table: { package: null, category: "data" },
  Tabs: { package: "@radix-ui/react-tabs", category: "navigation" },
  Textarea: { package: null, category: "form" },
  Toast: { package: "@radix-ui/react-toast", category: "feedback" },
  Toggle: { package: "@radix-ui/react-toggle", category: "action" },
  ToggleGroup: { package: "@radix-ui/react-toggle-group", category: "action" },
  Tooltip: { package: "@radix-ui/react-tooltip", category: "overlay" },
};

// Domain-specific components that should NOT be recommended for migration.
const DOMAIN_SPECIFIC = new Set([
  "StoryRow",
  "PONav",
  "StorySpecs",
  "KpiStrip",
  "PageHeader",
  "ErrorNote",
  "EmptyNote",
  "ProfileBadge",
  "ReadinessIndicator",
  "DismissibleActivable",
  "StoriesNav",
  "RelatedLinks",
  "AlertBadge",
  "ConnectionBanner",
  "ProfileScopeNotice",
  "CaptureStatusPanel",
  "ScopeChangeRequestsPanel",
  "ScopeDecisionTimeline",
  "GovernanceDriftPanel",
  "GovernanceHistoryPanel",
  "CodeCoveragePanel",
  "CodeFindingRow",
  "CodeMarkersSection",
  "DuplicateReviewPanel",
  "ServiceAdvisorPanel",
  "WorkflowStepsPanel",
  "EpicInfrastructureMap",
  "ArchitectureDiagram",
  "FocusManagement",
  "BacklogReadinessView",
  "ComplianceSummary",
  "AdminPageShell",
  "FormControls",
]);

// Components already migrated to shadcn/radix-based primitives.
const ALREADY_MIGRATED = new Set([
  "dialog",
  "dropdown-menu",
  "popover",
  "select",
  "tooltip",
  "calendar",
  "date-picker",
]);

const MIGRATABLE_CANDIDATES = new Set([
  "Avatar",
  "Tabs",
  "Breadcrumb",
  "Badge",
  "Skeleton",
  "Textarea",
  "DataTable",
  "Button",
  "Card",
  "Input",
  "Label",
  "Switch",
  "Checkbox",
  "Progress",
  "Separator",
  "Accordion",
  "Alert",
  "Popover",
  "Table",
  "Toggle",
]);

/**
 * Normalize a component file name to a PascalCase component name.
 */
function componentNameFromFile(filePath) {
  const base = path.basename(filePath, ".tsx");
  if (base === "index") return "index";
  return base
    .split(/[-_]/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

/**
 * Read file content safely.
 */
async function readContent(filePath) {
  return fs.readFile(filePath, "utf-8");
}

/**
 * Check whether a component is already shadcn/radix-based.
 */
function isShadcnBased(content) {
  return (
    /from ['"]@radix-ui\/react-/.test(content) ||
    /from ['"]cmdk['"]/.test(content)
  );
}

/**
 * Extract exported component names from content.
 */
function extractExports(content) {
  const names = new Set();
  const exportFn =
    /export\s+(?:default\s+)?(?:function|const|class)\s+([A-Z][A-Za-z0-9_]*)/g;
  let match;
  while ((match = exportFn.exec(content)) !== null) names.add(match[1]);
  const exportNamed = /export\s*\{([^}]+)\}/g;
  while ((match = exportNamed.exec(content)) !== null) {
    for (const part of match[1].split(",")) {
      const cleaned = part
        .trim()
        .split(/\s+as\s+/)
        .pop()
        .trim();
      if (/^[A-Z]/.test(cleaned)) names.add(cleaned);
    }
  }
  return [...names];
}

/**
 * Count how many files across src import a given component name.
 */
async function countUsage(componentNames) {
  const counts = {};
  for (const name of componentNames) counts[name] = 0;

  async function walk(dir) {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === "node_modules" || entry.name.startsWith("."))
          continue;
        await walk(fullPath);
      } else if (/\.(tsx|ts|jsx|js)$/.test(entry.name)) {
        const content = await fs.readFile(fullPath, "utf-8");
        for (const name of componentNames) {
          // Match named imports or default imports of this component
          const named = new RegExp(
            `import\\s*\\{[^}]*\\b${name}\\b[^}]*\\}\\s*from`,
          ).test(content);
          const def = new RegExp(`import\\s+${name}\\s+from`).test(content);
          if (named || def) counts[name] += 1;
        }
      }
    }
  }

  await walk(SRC_DIR);
  return counts;
}

/**
 * Compute similarity score (0-100) between a custom component and its shadcn equivalent.
 * Based purely on structure/name props (since both are React components with className).
 */
function similarityScore(name, content, lines) {
  let score = 40; // base for being a React component of matching name

  // Name matches a known shadcn component exactly -> strong signal
  if (SHADCN_CATALOG[name]) score += 30;

  // Uses React + className pattern -> standard shadcn shape
  if (/className/.test(content)) score += 10;
  if (/React\.ComponentProps|HTMLAttributes|forwardRef|<[a-z]+/.test(content))
    score += 10;

  // Simple wrapper shape (single root element) -> shadcn-style primitive
  if (lines < 150) score += 5;

  // Already shadcn-ish props (variant, size) -> more compatible API
  if (/variant|size/.test(content)) score += 5;

  return Math.min(100, score);
}

/**
 * Estimate effort for migrating a component.
 */
function estimateEffort(name, lines, usageCount) {
  let base;
  if (lines < 60) base = "S (1-2h)";
  else if (lines < 150) base = "M (2-4h)";
  else base = "L (4-8h)";

  // High usage increases testing effort
  const testing = usageCount >= 20 ? " + tests" : "";

  return `${base}${testing}`;
}

/**
 * Priority: (usageCount, similarity) -> higher first.
 */
function priorityScore(usageCount, similarity) {
  return usageCount * (similarity / 100);
}

async function main() {
  console.log("Scanning components for migration candidates...");

  // Collect all .tsx files (non-test) in components dir, including internal/.
  const files = [];
  async function walk(dir) {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name.includes("test") || entry.name.startsWith("__"))
          continue;
        await walk(fullPath);
      } else if (
        entry.name.endsWith(".tsx") &&
        !entry.name.includes(".test.")
      ) {
        files.push(fullPath);
      }
    }
  }
  await walk(COMPONENTS_DIR);

  // Build a map: exported component name -> defining file (prefer actual definitions
  // over re-export shims like Badge.tsx). Handles standalone files (Avatar.tsx) and
  // grouped files (internal/primitives.tsx).
  const definitionMap = new Map();
  for (const filePath of files) {
    const content = await readContent(filePath);
    const exported = extractExports(content);
    for (const name of exported) {
      const hasRealDefinition = new RegExp(
        `export\\s+(?:default\\s+)?(?:function|const|class)\\s+${name}\\b`,
      ).test(content);
      const already = definitionMap.get(name);
      if (!already || (hasRealDefinition && !already.hasRealDefinition)) {
        definitionMap.set(name, { filePath, content, hasRealDefinition });
      }
    }
  }

  // Determine component details: standalone components plus catalog-named exports
  // from grouped/internal files and re-export shims.
  const components = [];
  const seen = new Set();
  for (const filePath of files) {
    const content = await readContent(filePath);
    const lines = content.split("\n").length;
    const shadcn = isShadcnBased(content);
    const exported = extractExports(content);
    const baseName = componentNameFromFile(filePath);
    const defsInFile = new Set();

    // Candidate component names defined/exported by this file.
    const names = new Set();
    if (/^[A-Z]/.test(baseName) && baseName !== "Index") names.add(baseName);
    for (const name of exported) {
      if (SHADCN_CATALOG[name] && !DOMAIN_SPECIFIC.has(name)) names.add(name);
    }

    for (const name of names) {
      if (seen.has(name)) continue;
      seen.add(name);
      const definition = definitionMap.get(name);
      const definingFile = definition ? definition.filePath : filePath;
      const definingContent = definition ? definition.content : content;
      const definingLines = definingContent.split("\n").length;
      const isDomain = DOMAIN_SPECIFIC.has(name);
      const definingShadcn = isShadcnBased(definingContent);
      const migrated =
        definingShadcn &&
        (ALREADY_MIGRATED.has(path.basename(definingFile, ".tsx")) ||
          ALREADY_MIGRATED.has(name.toLowerCase()));
      components.push({
        name,
        path: path.relative(COMPONENTS_DIR, definingFile),
        lines: definingLines,
        shadcn,
        exported: [...defsInFile, ...exported],
        isDomain,
        migrated,
        content: definingContent,
      });
    }
  }

  // Count usage across src for all exported component names.
  const allNames = new Set();
  for (const c of components) {
    allNames.add(c.name);
    for (const e of c.exported) allNames.add(e);
  }
  const usageCounts = await countUsage([...allNames]);

  // Build recommendations for candidate components.
  const recommendations = [];
  const alreadyMigrated = [];
  const skippedDomain = [];

  for (const comp of components) {
    if (comp.migrated) {
      alreadyMigrated.push({
        name: comp.name,
        path: comp.path,
        lines: comp.lines,
        note: "Already shadcn/radix-based",
      });
      continue;
    }

    if (comp.isDomain) {
      skippedDomain.push({
        name: comp.name,
        path: comp.path,
        lines: comp.lines,
      });
      continue;
    }

    const shadcnName = SHADCN_CATALOG[comp.name] ? comp.name : null;
    if (!shadcnName) continue;

    const similarity = similarityScore(comp.name, comp.content, comp.lines);
    if (similarity < 80) continue;

    // Usage: count imports of the component name
    const uses = Math.max(
      usageCounts[comp.name] || 0,
      ...comp.exported.map((e) => usageCounts[e] || 0),
    );
    const effort = estimateEffort(comp.name, comp.lines, uses);
    const priority = priorityScore(uses, similarity);

    recommendations.push({
      name: comp.name,
      path: comp.path,
      lines: comp.lines,
      similarity,
      usage: uses,
      effort,
      priority,
      shadcnEquivalent: comp.name,
      shadcnPackage: SHADCN_CATALOG[comp.name].package,
      category: SHADCN_CATALOG[comp.name].category,
      suggestedStory: `Migrate custom ${comp.name} to shadcn/ui ${comp.name}`,
    });
  }

  recommendations.sort((a, b) => b.priority - a.priority);

  const summary = {
    totalComponentsScanned: components.length,
    candidates: recommendations.length,
    alreadyMigrated: alreadyMigrated.length,
    skippedDomainSpecific: skippedDomain.length,
    topPriority: recommendations.slice(0, 10).map((r) => ({
      name: r.name,
      usage: r.usage,
      similarity: r.similarity,
      effort: r.effort,
    })),
  };

  const output = {
    generated: new Date().toISOString(),
    summary,
    recommendations,
    alreadyMigrated,
    skippedDomainSpecific: skippedDomain,
  };

  await fs.writeFile(OUTPUT_FILE, JSON.stringify(output, null, 2));

  console.log(`\n✓ Scanned ${components.length} components`);
  console.log(
    `✓ ${recommendations.length} migration candidates (≥80% similarity)`,
  );
  console.log(
    `✓ ${alreadyMigrated.length} already migrated (shadcn/radix-based)`,
  );
  console.log(`✓ ${skippedDomain.length} domain-specific components skipped`);
  console.log(`✓ Output written to ${OUTPUT_FILE}`);
  console.log("\nTop recommendations:");
  for (const rec of recommendations.slice(0, 10)) {
    console.log(
      `  - ${rec.name}: usage=${rec.usage}, similarity=${rec.similarity}%, effort=${rec.effort}`,
    );
  }
}

main().catch((err) => {
  console.error("Error:", err);
  process.exit(1);
});
