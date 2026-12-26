#!/usr/bin/env node
import fs from "node:fs";
import http from "node:http";
import https from "node:https";
import path from "node:path";

export const IMPACT_PRIORITY = {
  critical: 1,
  serious: 2,
  moderate: 3,
  minor: 4,
};

export const IMPACT_ORDER = ["critical", "serious", "moderate", "minor"];

const RUNTIME_RULES = {
  positiveTabindex: {
    id: "positive-tabindex",
    impact: "serious",
    help: "Avoid positive tabindex values that create keyboard navigation traps",
    helpUrl: "https://www.w3.org/WAI/WCAG21/Understanding/focus-order.html",
    description:
      "Elements with tabindex > 0 disrupt natural focus order and can trap keyboard users. Use tabindex 0 or -1 instead.",
  },
  focusableAriaHidden: {
    id: "focusable-aria-hidden",
    impact: "serious",
    help: "Focusable elements must not be hidden from assistive technology",
    helpUrl: "https://www.w3.org/WAI/WCAG21/Understanding/name-role-value.html",
    description:
      'A keyboard-focusable element sits inside an aria-hidden="true" subtree, so keyboard users can reach it while screen reader users cannot.',
  },
  interactiveWithoutName: {
    id: "interactive-without-name",
    impact: "critical",
    help: "Interactive controls must have an accessible name",
    helpUrl: "https://www.w3.org/WAI/WCAG21/Understanding/name-role-value.html",
    description:
      "Buttons, links and form controls must expose an accessible name via visible text, aria-label, aria-labelledby or title.",
  },
};

function addRuntimeGroups(report, groups) {
  const seen = new Map();

  for (const route of report.routes ?? []) {
    const checks = route.runtimeChecks;
    if (!checks) continue;
    for (const [checkKey, rule] of Object.entries(RUNTIME_RULES)) {
      const entries = checks[checkKey] ?? [];
      for (const entry of entries) {
        const target =
          typeof entry === "string"
            ? entry
            : (entry.selector ?? JSON.stringify(entry));
        const key = rule.id;
        if (!seen.has(key)) {
          if (!groups.has(key)) {
            groups.set(key, {
              id: rule.id,
              impact: rule.impact,
              help: rule.help,
              helpUrl: rule.helpUrl,
              description: rule.description,
              routes: [],
              nodeCount: 0,
              examples: [],
            });
          }
          seen.set(key, groups.get(key));
        }
        const group = seen.get(key);
        if (!group.routes.includes(route.path)) group.routes.push(route.path);
        group.nodeCount += 1;
        if (group.examples.length < 5) {
          group.examples.push({
            route: route.path,
            target: [target],
            failureSummary:
              checkKey === "positiveTabindex" && entry.tabindex
                ? `tabindex="${entry.tabindex}"`
                : rule.help,
          });
        }
      }
    }
  }
}

export function groupViolations(report) {
  const groups = new Map();

  for (const route of report.routes ?? []) {
    for (const violation of route.violations ?? []) {
      const key = violation.id;
      if (!groups.has(key)) {
        groups.set(key, {
          id: violation.id,
          impact: violation.impact ?? "minor",
          help: violation.help,
          helpUrl: violation.helpUrl,
          description: violation.description,
          routes: [],
          nodeCount: 0,
          examples: [],
        });
      }
      const group = groups.get(key);
      group.routes.push(route.path);
      group.nodeCount += violation.nodes?.length ?? 0;
      for (const node of violation.nodes ?? []) {
        if (group.examples.length < 5) {
          group.examples.push({
            route: route.path,
            target: node.target,
            failureSummary: node.failureSummary,
          });
        }
      }
      if (
        IMPACT_ORDER.indexOf(violation.impact) <
        IMPACT_ORDER.indexOf(group.impact)
      ) {
        group.impact = violation.impact;
      }
    }
  }

  addRuntimeGroups(report, groups);

  return [...groups.values()].sort((a, b) => {
    const byImpact =
      IMPACT_ORDER.indexOf(a.impact) - IMPACT_ORDER.indexOf(b.impact);
    return byImpact !== 0 ? byImpact : a.id.localeCompare(b.id);
  });
}

export function buildStoryDraft(group) {
  const priority = IMPACT_PRIORITY[group.impact] ?? 3;
  const routes = [...new Set(group.routes)].sort();
  return {
    title: `[a11y] ${group.impact}: ${group.id} — ${group.help}`,
    priority,
    labels: ["accessibility", "wcag-2.1-aa", "a11y-audit", "profile:admin"],
    description: [
      `## Summary`,
      `WCAG 2.1 AA accessibility audit finding **${group.id}** (${group.impact}): ${group.help}`,
      "",
      group.description ? `${group.description}` : "",
      "",
      `- Rule: ${group.id}`,
      `- Help: ${group.helpUrl}`,
      `- Affected routes (${routes.length}): ${routes.map((route) => `\`${route}\``).join(", ")}`,
      `- Affected nodes: ${group.nodeCount}`,
      "",
      `## Examples`,
      ...group.examples.map(
        (example) =>
          `- \`${example.route}\` ${JSON.stringify(example.target)}${example.failureSummary ? ` — ${example.failureSummary}` : ""}`,
      ),
      "",
      `## Acceptance criteria`,
      `- Fix the ${group.id} violation on every affected route`,
      `- Re-run the WCAG 2.1 AA audit and confirm ${group.id} has no remaining violations`,
      `- Keep the existing responsive and accessibility lint gates green`,
    ]
      .join("\n")
      .trim(),
  };
}

export function postIssueJson(baseUrl, payload, apiKey) {
  return new Promise((resolve, reject) => {
    const url = new URL("/api/v1/issues", baseUrl);
    const lib = url.protocol === "https:" ? https : http;
    const body = JSON.stringify(payload);
    const request = lib.request(
      url,
      {
        method: "POST",
        headers: {
          "Content-Length": Buffer.byteLength(body),
          "Content-Type": "application/json",
          Host: "mnemosyne.homelab.local",
          "X-API-Key": apiKey,
        },
      },
      (response) => {
        let data = "";
        response.setEncoding("utf8");
        response.on("data", (chunk) => {
          data += chunk;
        });
        response.on("end", () => {
          if (
            !response.statusCode ||
            response.statusCode < 200 ||
            response.statusCode >= 300
          ) {
            reject(
              new Error(
                `Mnemosyne create failed: ${response.statusCode} ${data}`,
              ),
            );
            return;
          }
          try {
            resolve(JSON.parse(data));
          } catch {
            resolve({});
          }
        });
      },
    );
    request.on("error", reject);
    request.write(body);
    request.end();
  });
}

export async function createStory(story, options = {}) {
  const baseUrl =
    options.baseUrl ?? process.env.MNEMOSYNE_API_URL ?? "http://192.168.10.200";
  const apiKey = options.apiKey ?? process.env.MNEMOSYNE_API_KEY;
  if (!apiKey)
    throw new Error("MNEMOSYNE_API_KEY is required to create stories");
  return postIssueJson(
    baseUrl,
    {
      title: story.title,
      description: story.description,
      priority: story.priority,
      labels: story.labels,
    },
    apiKey,
  );
}

export async function run(argv = process.argv.slice(2), env = process.env) {
  const reportPath =
    argv.find((arg) => !arg.startsWith("--")) ??
    "reports/accessibility/wcag-audit.json";
  const create = argv.includes("--create");
  const report = JSON.parse(fs.readFileSync(reportPath, "utf8"));
  const groups = groupViolations(report);
  const drafts = groups.map(buildStoryDraft);

  console.log(`Accessibility audit report: ${reportPath}`);
  console.log(`WCAG standard: ${report.standard ?? "WCAG 2.1 AA"}`);
  console.log(`Violation groups: ${groups.length}`);
  for (const story of drafts) {
    console.log(`- [P${story.priority}] ${story.title}`);
  }

  const outputDir = path.dirname(reportPath);
  const draftPath = path.join(outputDir, "story-drafts.json");
  fs.writeFileSync(draftPath, `${JSON.stringify(drafts, null, 2)}\n`);
  console.log(`Story drafts written: ${draftPath}`);

  if (!create) {
    console.log(
      "Dry run: pass --create with MNEMOSYNE_API_KEY to create stories.",
    );
    return { drafts, created: [] };
  }

  const created = [];
  for (const draft of drafts) {
    const result = await createStory(draft, {
      apiKey: env.MNEMOSYNE_API_KEY,
      baseUrl: env.MNEMOSYNE_API_URL,
    });
    created.push({ identifier: result.identifier, title: draft.title });
    console.log(`Created ${result.identifier}: ${draft.title}`);
  }
  return { drafts, created };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  run().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
