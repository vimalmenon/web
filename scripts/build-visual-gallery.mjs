#!/usr/bin/env node
/**
 * Build the browsable admin visual baseline library.
 *
 * Reads the Playwright snapshot directory and writes:
 *   apps/admin/visual-baselines/manifest.json  (machine-readable index for UX review agents)
 *   apps/admin/visual-baselines/index.html     (static gallery for humans)
 *   apps/admin/visual-baselines/<viewport>/<page>.png
 *
 * Optional --current <test-results dir> copies before/after/diff images from a
 * Playwright run into visual-baselines/current/ and records them in the manifest.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(scriptDir, "..");

export const PAGES = [
  {
    slug: "backlog-page",
    title: "Story backlog",
    route: "/stories/backlog",
    description: "Admin story backlog with filters and search.",
  },
  {
    slug: "work-epics-list",
    title: "Work — Epics list",
    route: "/work/stories/epics",
    description: "Epic list with search and filter controls.",
  },
  {
    slug: "epic-detail-COM-90",
    title: "Epic detail — COM-90",
    route: "/work/epics/COM-90",
    description: "Single epic view with child stories.",
  },
  {
    slug: "story-detail-COM-101",
    title: "Story detail — COM-101",
    route: "/work/stories/epics/COM-101",
    description: "Individual story view with specs and metadata.",
  },
  {
    slug: "agent-detail-sophia",
    title: "Agent detail — Ask Sophia",
    route: "/agents/sophia",
    description: "Agent profile with objectives, tools and skills.",
  },
];

export const VIEWPORTS = [
  {
    id: "desktop",
    label: "Desktop · 1440×1000",
    width: 1440,
    height: 1000,
    suffix: "",
  },
  {
    id: "mobile",
    label: "Mobile · 375×812",
    width: 375,
    height: 812,
    suffix: "-mobile",
  },
];

const PLATFORM_PREFERENCE = ["linux", "darwin"];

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

function findBaseline(snapshotsDir, pageSlug, viewport) {
  for (const platform of PLATFORM_PREFERENCE) {
    const filename = `${pageSlug}${viewport.suffix}-${platform}.png`;
    const candidate = path.join(snapshotsDir, filename);
    if (fs.existsSync(candidate)) return candidate;
  }
  // Fall back to any platform suffix present for this page/viewport.
  if (!fs.existsSync(snapshotsDir)) return null;
  const prefix = `${pageSlug}${viewport.suffix}-`;
  const match = fs
    .readdirSync(snapshotsDir)
    .find((name) => name.startsWith(prefix) && name.endsWith(".png"));
  return match ? path.join(snapshotsDir, match) : null;
}

function collectCurrentImages(currentDir) {
  if (!currentDir || !fs.existsSync(currentDir)) return [];
  const found = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile()) {
        const match = /^(?<key>.+)-(actual|expected|diff)\.png$/.exec(
          entry.name,
        );
        if (match) {
          found.push({ key: match.groups.key, kind: match[2], source: full });
        }
      }
    }
  };
  walk(currentDir);
  return found;
}

function pageViewportFromKey(key) {
  for (const viewport of VIEWPORTS) {
    for (const page of PAGES) {
      if (key === `${page.slug}${viewport.suffix}`) {
        return { page, viewport };
      }
    }
  }
  return null;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function buildGallery({
  snapshotsDir = path.join(
    REPO_ROOT,
    "tests/admin-visual/admin-pages.spec.ts-snapshots",
  ),
  outputDir = path.join(REPO_ROOT, "apps/admin/visual-baselines"),
  currentDir = null,
  pages = PAGES,
  viewports = VIEWPORTS,
} = {}) {
  fs.mkdirSync(outputDir, { recursive: true });

  const manifestPages = [];
  const missing = [];

  for (const page of pages) {
    const viewportsOut = {};
    for (const viewport of viewports) {
      const source = findBaseline(snapshotsDir, page.slug, viewport);
      if (!source) {
        missing.push({ page: page.slug, viewport: viewport.id });
        continue;
      }
      const targetRelative = `${viewport.id}/${page.slug}.png`;
      const target = path.join(outputDir, targetRelative);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.copyFileSync(source, target);
      // Also expose a flat copy at the root so tools that scan the visual-baselines
      // directory directly (non-recursive) still discover every baseline PNG.
      const flatRelative = `${viewport.id}-${page.slug}.png`;
      fs.copyFileSync(source, path.join(outputDir, flatRelative));
      viewportsOut[viewport.id] = {
        label: viewport.label,
        image: targetRelative,
        flat_image: flatRelative,
        width: viewport.width,
        height: viewport.height,
      };
    }
    manifestPages.push({
      slug: page.slug,
      title: page.title,
      route: page.route,
      description: page.description,
      viewports: viewportsOut,
    });
  }

  const currentDirOut = path.join(outputDir, "current");
  if (fs.existsSync(currentDirOut)) {
    fs.rmSync(currentDirOut, { recursive: true, force: true });
  }
  const current = collectCurrentImages(currentDir).map((item) => {
    const mapping = pageViewportFromKey(item.key);
    const slug = mapping?.page.slug ?? item.key;
    const viewportId = mapping?.viewport.id ?? "unknown";
    const rel = `current/${viewportId}-${slug}-${item.kind}.png`;
    const target = path.join(outputDir, rel);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(item.source, target);
    return {
      key: item.key,
      page: slug,
      viewport: viewportId,
      kind: item.kind,
      image: rel,
    };
  });

  const manifest = {
    schema: "visual-baselines/v1",
    generated_by: "scripts/build-visual-gallery.mjs",
    pages: manifestPages,
    current,
  };

  fs.writeFileSync(
    path.join(outputDir, "manifest.json"),
    `${JSON.stringify(manifest, null, 2)}\n`,
  );

  const html = renderGalleryHtml(manifest, viewports);
  fs.writeFileSync(path.join(outputDir, "index.html"), html);

  return { manifest, missing };
}

function renderGalleryHtml(manifest, viewports) {
  const viewportIds = viewports.map((viewport) => viewport.id);
  const cards = manifest.pages
    .map((page) => {
      const shots = viewportIds
        .filter((id) => page.viewports[id])
        .map((id) => {
          const shot = page.viewports[id];
          return `<figure class="shot">
        <a href="${escapeHtml(shot.image)}"><img src="${escapeHtml(shot.image)}" alt="${escapeHtml(page.title)} at ${escapeHtml(shot.label)}" loading="lazy" /></a>
        <figcaption>${escapeHtml(shot.label)}</figcaption>
      </figure>`;
        })
        .join("\n      ");
      return `<section class="page" id="${escapeHtml(page.slug)}">
    <h2>${escapeHtml(page.title)}</h2>
    <p class="route"><code>${escapeHtml(page.route)}</code> · ${escapeHtml(page.description)}</p>
    <div class="shots">
      ${shots}
    </div>
  </section>`;
    })
    .join("\n  ");

  const currentSection = manifest.current.length
    ? `<section class="current">
    <h2>Current run — before / after / diff</h2>
    <ul>
      ${manifest.current
        .map(
          (item) =>
            `<li><strong>${escapeHtml(item.page)}</strong> (${escapeHtml(item.viewport)}) — ${escapeHtml(item.kind)}: <a href="${escapeHtml(item.image)}">${escapeHtml(item.image)}</a></li>`,
        )
        .join("\n      ")}
    </ul>
  </section>`
    : "";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Admin visual baselines</title>
  <style>
    :root { color-scheme: light dark; }
    body { margin: 0 auto; max-width: 1400px; padding: 24px; font-family: system-ui, sans-serif; line-height: 1.5; }
    header { margin-bottom: 24px; }
    h1 { margin: 0 0 8px; }
    .note { max-width: 80ch; }
    .page { border-top: 1px solid #8884; padding: 16px 0 24px; }
    .route { margin-top: 0; }
    code { font-size: 0.9em; }
    .shots { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px; align-items: start; }
    figure { margin: 0; }
    figcaption { font-size: 0.85rem; opacity: 0.8; margin-top: 4px; }
    .shot img { width: 100%; height: auto; border: 1px solid #8884; border-radius: 8px; background: #fff; }
    .current { border-top: 1px solid #8884; padding-top: 16px; }
  </style>
</head>
<body>
  <header>
    <h1>Admin visual baselines</h1>
    <p class="note">Committed Playwright baselines for the admin dashboard, captured per page and viewport. UX review agents and designers can inspect rendered pages here without running the app. See <code>manifest.json</code> for the machine-readable index. Follow-up UX improvements should be filed as stories under the UX review epic.</p>
  </header>
  ${cards}
  ${currentSection}
</body>
</html>
`;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const snapshotsDir = args.snapshots
    ? path.resolve(args.snapshots)
    : path.join(REPO_ROOT, "tests/admin-visual/admin-pages.spec.ts-snapshots");
  const outputDir = args.output
    ? path.resolve(args.output)
    : path.join(REPO_ROOT, "apps/admin/visual-baselines");
  const currentDir = args.current ? path.resolve(args.current) : null;

  const { manifest, missing } = buildGallery({
    snapshotsDir,
    outputDir,
    currentDir,
  });
  for (const item of missing) {
    console.warn(`Missing baseline: ${item.page} (${item.viewport})`);
  }
  console.log(
    `Visual gallery: ${manifest.pages.length} pages, ${manifest.current.length} current diff image(s), output ${path.relative(REPO_ROOT, outputDir)}`,
  );
  if (missing.length > 0 && args.strict) process.exitCode = 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main();
}
