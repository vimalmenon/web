import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  buildStoryDraft,
  groupViolations,
  IMPACT_PRIORITY,
  run,
} from "./generate-a11y-stories.mjs";

const report = {
  generatedAt: "2026-12-25T00:00:00.000Z",
  standard: "WCAG 2.1 AA",
  routes: [
    {
      name: "dashboard",
      path: "/",
      violations: [
        {
          id: "color-contrast",
          impact: "serious",
          help: "Elements must have sufficient color contrast",
          helpUrl: "https://dequeuniversity.com/rules/axe/4.10/color-contrast",
          description:
            "Ensure contrast ratio is at least 4.5:1 for normal text.",
          nodes: [
            {
              target: ["main .muted"],
              failureSummary: "Expected contrast ratio 4.5:1, got 3.1:1",
            },
          ],
        },
      ],
    },
    {
      name: "stories backlog",
      path: "/stories/backlog",
      violations: [
        {
          id: "color-contrast",
          impact: "critical",
          help: "Elements must have sufficient color contrast",
          helpUrl: "https://dequeuniversity.com/rules/axe/4.10/color-contrast",
          description:
            "Ensure contrast ratio is at least 4.5:1 for normal text.",
          nodes: [
            { target: ["main .badge"], failureSummary: "Low contrast" },
            { target: ["main .tag"], failureSummary: "Low contrast" },
          ],
        },
        {
          id: "button-name",
          impact: "critical",
          help: "Buttons must have discernible text",
          helpUrl: "https://dequeuniversity.com/rules/axe/4.10/button-name",
          description: "Ensure buttons have accessible text.",
          nodes: [{ target: ["button.icon"], failureSummary: "Missing text" }],
        },
      ],
    },
  ],
};

test("groups violations by rule, merging routes and keeping the worst impact", () => {
  const groups = groupViolations(report);
  assert.deepEqual(
    groups.map((group) => group.id),
    ["button-name", "color-contrast"],
  );
  const contrast = groups.find((group) => group.id === "color-contrast");
  assert.equal(contrast.impact, "critical");
  assert.equal(contrast.nodeCount, 3);
  assert.deepEqual(contrast.routes, ["/", "/stories/backlog"]);
  assert.equal(contrast.examples.length, 3);
});

test("builds a story draft with priority mapped from impact", () => {
  const [buttonName] = groupViolations(report);
  const draft = buildStoryDraft(buttonName);
  assert.equal(draft.priority, IMPACT_PRIORITY.critical);
  assert.match(
    draft.title,
    /^\[a11y\] critical: button-name — Buttons must have discernible text$/,
  );
  assert.deepEqual(draft.labels, [
    "accessibility",
    "wcag-2.1-aa",
    "a11y-audit",
    "profile:admin",
  ]);
  assert.match(draft.description, /WCAG 2.1 AA accessibility audit finding/);
  assert.match(draft.description, /Affected routes/);
  assert.match(draft.description, /Re-run the WCAG 2.1 AA audit/);
});

test("includes runtime keyboard trap and accessible-name checks as violation groups", () => {
  const runtimeReport = {
    routes: [
      {
        name: "oracle",
        path: "/team/oracle",
        violations: [],
        runtimeChecks: {
          positiveTabindex: [{ selector: "div.cta", tabindex: 3 }],
          focusableAriaHidden: ["select.hidden"],
          interactiveWithoutName: [{ role: "button", selector: "button.icon" }],
        },
      },
    ],
  };
  const groups = groupViolations(runtimeReport);
  assert.deepEqual(
    groups.map((group) => group.id),
    ["interactive-without-name", "focusable-aria-hidden", "positive-tabindex"],
  );
  const trap = groups.find((group) => group.id === "positive-tabindex");
  assert.equal(trap.impact, "serious");
  assert.equal(trap.nodeCount, 1);
  assert.match(trap.examples[0].failureSummary, /tabindex="3"/);
});

test("dry-run writes story drafts from a report file without creating issues", async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "a11y-stories-"));
  const reportPath = path.join(directory, "wcag-audit.json");
  fs.writeFileSync(reportPath, JSON.stringify(report));

  const result = await run([reportPath], {});

  assert.equal(result.drafts.length, 2);
  assert.deepEqual(result.created, []);
  const drafts = JSON.parse(
    fs.readFileSync(path.join(directory, "story-drafts.json"), "utf8"),
  );
  assert.equal(drafts.length, 2);
});

test("--create posts every draft through the Mnemosyne API", async () => {
  const directory = fs.mkdtempSync(
    path.join(os.tmpdir(), "a11y-stories-create-"),
  );
  const reportPath = path.join(directory, "wcag-audit.json");
  fs.writeFileSync(reportPath, JSON.stringify(report));

  const calls = [];
  const server = http.createServer((request, response) => {
    let body = "";
    request.on("data", (chunk) => {
      body += chunk;
    });
    request.on("end", () => {
      calls.push({
        body: JSON.parse(body),
        headers: request.headers,
        method: request.method,
        url: request.url,
      });
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(JSON.stringify({ identifier: `COM-${900 + calls.length}` }));
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const { port } = server.address();
    const result = await run([reportPath, "--create"], {
      MNEMOSYNE_API_KEY: "test-key",
      MNEMOSYNE_API_URL: `http://127.0.0.1:${port}`,
    });
    assert.equal(result.created.length, 2);
    assert.equal(calls.length, 2);
    assert.equal(calls[0].url, "/api/v1/issues");
    assert.equal(calls[0].method, "POST");
    assert.equal(calls[0].headers.host, "mnemosyne.homelab.local");
    assert.equal(calls[0].headers["x-api-key"], "test-key");
    assert.equal(calls[0].body.priority, 1);
    assert.ok(calls[0].body.labels.includes("accessibility"));
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
