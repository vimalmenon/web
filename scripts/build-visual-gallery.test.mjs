import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { PAGES, VIEWPORTS, buildGallery } from "./build-visual-gallery.mjs";
import {
  collectVisualDiffs,
  describeKey,
  renderCommentBody,
} from "./attach-visual-review.mjs";

function writePng(dir, name) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, name), `fake-png:${name}`);
}

test("gallery writes manifest, html and page/viewport images", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "visual-gallery-"));
  const snapshots = path.join(root, "snapshots");
  const output = path.join(root, "out");
  for (const page of PAGES) {
    for (const viewport of VIEWPORTS) {
      writePng(snapshots, `${page.slug}${viewport.suffix}-linux.png`);
      writePng(snapshots, `${page.slug}${viewport.suffix}-darwin.png`);
    }
  }

  const { manifest, missing } = buildGallery({
    snapshotsDir: snapshots,
    outputDir: output,
  });
  assert.deepEqual(missing, []);
  assert.equal(manifest.schema, "visual-baselines/v1");
  assert.equal(manifest.pages.length, PAGES.length);
  for (const page of manifest.pages) {
    assert.ok(page.viewports.desktop);
    assert.ok(page.viewports.mobile);
    assert.match(page.viewports.desktop.image, /^desktop\/.+\.png$/);
    assert.match(page.viewports.mobile.image, /^mobile\/.+\.png$/);
    assert.equal(page.viewports.desktop.flat_image, `desktop-${page.slug}.png`);
    assert.equal(page.viewports.mobile.flat_image, `mobile-${page.slug}.png`);
    assert.ok(
      fs.existsSync(path.join(output, page.viewports.desktop.flat_image)),
    );
    assert.ok(
      fs.existsSync(path.join(output, page.viewports.mobile.flat_image)),
    );
  }
  // Linux baseline is preferred over darwin.
  const desktopFile = path.join(
    output,
    manifest.pages[0].viewports.desktop.image,
  );
  assert.equal(
    fs.readFileSync(desktopFile, "utf8"),
    `fake-png:${PAGES[0].slug}-linux.png`,
  );

  const html = fs.readFileSync(path.join(output, "index.html"), "utf8");
  for (const page of manifest.pages) {
    assert.ok(html.includes(page.title));
    assert.ok(html.includes(`desktop/${page.slug}.png`));
    assert.ok(html.includes(`mobile/${page.slug}.png`));
  }
  assert.ok(fs.existsSync(path.join(output, "manifest.json")));
});

test("gallery records missing baselines without crashing", () => {
  const root = fs.mkdtempSync(
    path.join(os.tmpdir(), "visual-gallery-missing-"),
  );
  const snapshots = path.join(root, "snapshots");
  const output = path.join(root, "out");
  writePng(snapshots, "backlog-page-linux.png");

  const { manifest, missing } = buildGallery({
    snapshotsDir: snapshots,
    outputDir: output,
  });
  assert.equal(manifest.pages.length, PAGES.length);
  assert.ok(
    missing.some(
      (item) => item.page === "backlog-page" && item.viewport === "mobile",
    ),
  );
  const backlog = manifest.pages.find((page) => page.slug === "backlog-page");
  assert.ok(backlog.viewports.desktop);
  assert.equal(backlog.viewports.mobile, undefined);
});

test("gallery copies current before/after/diff images and lists them in html", () => {
  const root = fs.mkdtempSync(
    path.join(os.tmpdir(), "visual-gallery-current-"),
  );
  const snapshots = path.join(root, "snapshots");
  const current = path.join(root, "test-results");
  const output = path.join(root, "out");
  for (const page of PAGES) {
    for (const viewport of VIEWPORTS) {
      writePng(snapshots, `${page.slug}${viewport.suffix}-linux.png`);
    }
  }
  writePng(
    path.join(current, "failed-1"),
    "story-detail-COM-101-mobile-actual.png",
  );
  writePng(
    path.join(current, "failed-1"),
    "story-detail-COM-101-mobile-expected.png",
  );
  writePng(
    path.join(current, "failed-1"),
    "story-detail-COM-101-mobile-diff.png",
  );

  const { manifest } = buildGallery({
    snapshotsDir: snapshots,
    outputDir: output,
    currentDir: current,
  });
  assert.equal(manifest.current.length, 3);
  assert.deepEqual(
    manifest.current
      .map((item) => `${item.viewport}-${item.page}-${item.kind}`)
      .sort(),
    [
      "mobile-story-detail-COM-101-actual",
      "mobile-story-detail-COM-101-diff",
      "mobile-story-detail-COM-101-expected",
    ],
  );
  const html = fs.readFileSync(path.join(output, "index.html"), "utf8");
  assert.ok(html.includes("Current run — before / after / diff"));
  assert.ok(html.includes("current/mobile-story-detail-COM-101-actual.png"));
});

test("collectVisualDiffs groups actual/expected/diff per screenshot key", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "visual-diffs-"));
  writePng(root, "backlog-page-actual.png");
  writePng(root, "backlog-page-diff.png");
  writePng(path.join(root, "nested"), "backlog-page-mobile-expected.png");
  fs.writeFileSync(path.join(root, "ignore.txt"), "not an image");

  const groups = collectVisualDiffs(root);
  assert.equal(groups.length, 2);
  const desktop = groups.find((group) => group.key === "backlog-page");
  assert.ok(desktop.actual);
  assert.ok(desktop.diff);
  assert.equal(desktop.expected, null);
  const mobile = groups.find((group) => group.key === "backlog-page-mobile");
  assert.ok(mobile.expected);
  assert.deepEqual(describeKey("story-detail-COM-101-mobile"), {
    slug: "story-detail-COM-101",
    viewport: "mobile",
  });
  assert.deepEqual(describeKey("backlog-page"), {
    slug: "backlog-page",
    viewport: "desktop",
  });
});

test("renderCommentBody includes inline before/after/diff image URLs", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "visual-body-"));
  writePng(root, "backlog-page-actual.png");
  writePng(root, "backlog-page-expected.png");
  writePng(root, "backlog-page-diff.png");
  const groups = collectVisualDiffs(root);
  const body = renderCommentBody(groups, {
    repo: "vimalmenon/web",
    branch: "visual-review/pr-123",
    prNumber: "123",
  });
  assert.ok(body.includes("before / after / diff"));
  assert.ok(
    body.includes(
      "https://raw.githubusercontent.com/vimalmenon/web/visual-review/pr-123/visual-review/pr-123/desktop-backlog-page-actual.png",
    ),
  );
  assert.ok(body.includes("desktop-backlog-page-expected.png"));
  assert.ok(body.includes("desktop-backlog-page-diff.png"));
  assert.ok(body.includes("visual-baselines/index.html"));
});

test("collectVisualDiffs and renderCommentBody handle empty results", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "visual-empty-"));
  assert.deepEqual(collectVisualDiffs(root), []);
  assert.deepEqual(collectVisualDiffs(path.join(root, "missing")), []);
});
