#!/usr/bin/env node
/**
 * Attach Playwright visual diff images to a pull request.
 *
 * Reads before/after/diff images from a Playwright test-results directory,
 * commits them to a dedicated `visual-review/pr-<number>` assets branch (so
 * they render inline in GitHub markdown via raw.githubusercontent.com), and
 * posts a PR comment with a before/after/diff table.
 *
 * Used by the admin-visual CI job. Safe to run locally with --dry-run.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(scriptDir, "..");

export function collectVisualDiffs(resultsDir) {
  if (!resultsDir || !fs.existsSync(resultsDir)) return [];
  const grouped = new Map();
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile()) {
        const match = /^(?<key>.+)-(actual|expected|diff)\.png$/.exec(
          entry.name,
        );
        if (!match) continue;
        const key = match.groups.key;
        if (!grouped.has(key)) {
          grouped.set(key, { key, actual: null, expected: null, diff: null });
        }
        grouped.get(key)[match[2]] = full;
      }
    }
  };
  walk(resultsDir);
  return [...grouped.values()].sort((a, b) => a.key.localeCompare(b.key));
}

export function describeKey(key) {
  const viewport = key.endsWith("-mobile") ? "mobile" : "desktop";
  const slug = viewport === "mobile" ? key.slice(0, -"-mobile".length) : key;
  return { slug, viewport };
}

export function renderCommentBody(groups, { repo, branch, prNumber }) {
  const rows = groups
    .map((group) => {
      const { slug, viewport } = describeKey(group.key);
      const dir = `visual-review/pr-${prNumber}`;
      const url = (kind) => {
        const file = group[kind] ? `${viewport}-${slug}-${kind}.png` : null;
        return file
          ? `https://raw.githubusercontent.com/${repo}/${branch}/${dir}/${file}`
          : null;
      };
      const cell = (kind, label) => {
        const src = url(kind);
        return src ? `![${label}](${src})` : "—";
      };
      return `| ${slug} | ${viewport} | ${cell("expected", "Before")} | ${cell("actual", "After")} | ${cell("diff", "Diff")} |`;
    })
    .join("\n");

  return `## Visual review — before / after / diff

Visual regression tests found **${groups.length}** changed screenshot${
    groups.length === 1 ? "" : "s"
  } on this PR.

| Page | Viewport | Before | After | Diff |
| --- | --- | --- | --- | --- |
${rows}

Images are stored on the \`${branch}\` assets branch for this PR. Browse the full baseline gallery in \`apps/admin/visual-baselines/index.html\` (\`manifest.json\` is the machine-readable index for UX review agents).
`;
}

function copyGroupImages(group, targetDir, prNumber) {
  fs.mkdirSync(targetDir, { recursive: true });
  const { slug, viewport } = describeKey(group.key);
  for (const kind of ["actual", "expected", "diff"]) {
    if (!group[kind]) continue;
    fs.copyFileSync(
      group[kind],
      path.join(targetDir, `${viewport}-${slug}-${kind}.png`),
    );
  }
}

function publishAssets({ repoRoot, repo, prNumber, branch, groups, dryRun }) {
  const worktreeDir = fs.mkdtempSync(
    path.join(repoRoot, ".visual-review-worktree-"),
  );
  try {
    execFileSync("git", ["worktree", "add", "--detach", worktreeDir, "HEAD"], {
      cwd: repoRoot,
      stdio: "pipe",
    });
    const targetDir = path.join(worktreeDir, "visual-review", `pr-${prNumber}`);
    fs.rmSync(targetDir, { recursive: true, force: true });
    for (const group of groups) copyGroupImages(group, targetDir, prNumber);

    execFileSync(
      "git",
      ["-C", worktreeDir, "add", `visual-review/pr-${prNumber}`],
      {
        stdio: "pipe",
      },
    );
    execFileSync(
      "git",
      [
        "-C",
        worktreeDir,
        "-c",
        "user.name=github-actions[bot]",
        "-c",
        "user.email=github-actions[bot]@users.noreply.github.com",
        "commit",
        "-m",
        `chore(visual-review): attach screenshots for PR #${prNumber}`,
      ],
      { stdio: "pipe" },
    );
    if (!dryRun) {
      execFileSync(
        "git",
        [
          "-C",
          worktreeDir,
          "push",
          "--force",
          "origin",
          `HEAD:refs/heads/${branch}`,
        ],
        { stdio: "pipe" },
      );
    }
  } finally {
    try {
      execFileSync("git", ["worktree", "remove", "--force", worktreeDir], {
        cwd: repoRoot,
        stdio: "pipe",
      });
    } catch {
      fs.rmSync(worktreeDir, { recursive: true, force: true });
    }
  }
}

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const value = argv[i];
    if (!value.startsWith("--")) continue;
    const key = value.slice(2);
    const next = argv[i + 1];
    if (!next || next.startsWith("--")) {
      args[key] = true;
    } else {
      args[key] = next;
      i += 1;
    }
  }
  return args;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const resultsDir = args.results
    ? path.resolve(args.results)
    : path.join(REPO_ROOT, "test-results");
  const repo = args.repo ?? process.env.GITHUB_REPOSITORY;
  const prNumber = args.pr ?? process.env.PR_NUMBER;
  const dryRun = Boolean(args["dry-run"]);

  if (!repo || !prNumber) {
    console.error(
      "attach-visual-review: --repo and --pr (or GITHUB_REPOSITORY/PR_NUMBER) are required",
    );
    process.exit(1);
  }

  const groups = collectVisualDiffs(resultsDir);
  if (groups.length === 0) {
    console.log(
      "attach-visual-review: no visual diffs found; skipping PR comment",
    );
    return;
  }

  const branch = `visual-review/pr-${prNumber}`;
  publishAssets({
    repoRoot: args["repo-root"] ? path.resolve(args["repo-root"]) : REPO_ROOT,
    repo,
    prNumber,
    branch,
    groups,
    dryRun,
  });
  const body = renderCommentBody(groups, { repo, branch, prNumber });
  if (dryRun) {
    console.log(body);
    return;
  }
  const bodyFile = path.join(
    REPO_ROOT,
    `.visual-review-comment-${prNumber}.md`,
  );
  fs.writeFileSync(bodyFile, body);
  try {
    execFileSync(
      "gh",
      [
        "pr",
        "comment",
        String(prNumber),
        "--repo",
        repo,
        "--body-file",
        bodyFile,
      ],
      { stdio: "inherit" },
    );
  } finally {
    fs.rmSync(bodyFile, { force: true });
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main();
}
