import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { expect, test } from "playwright/test";

const apps = [
  { name: "vimalmenon", port: 4173 },
  { name: "completeautomate", port: 4174 },
];

const expectedLocalCommit = (appName: string): string | null | undefined => {
  const versionPath = resolve(
    process.cwd(),
    "apps",
    appName,
    "out",
    "version.json",
  );

  if (!existsSync(versionPath)) {
    return undefined;
  }

  const version = JSON.parse(readFileSync(versionPath, "utf8")) as {
    commit?: string | null;
  };

  return version.commit;
};

for (const app of apps) {
  test(`${app.name} static site smoke test`, async ({ page, request }) => {
    test.skip(
      Boolean(process.env.SMOKE_APP) && process.env.SMOKE_APP !== app.name,
    );

    const port = process.env.SMOKE_APP ? 4173 : app.port;
    const baseUrl = `http://127.0.0.1:${port}`;

    const consoleErrors: string[] = [];
    const failedRequests: string[] = [];

    page.on("console", (message) => {
      if (message.type() === "error") {
        consoleErrors.push(message.text());
      }
    });

    page.on("requestfailed", (request) => {
      failedRequests.push(
        `${request.method()} ${request.url()} (${request.failure()?.errorText ?? "unknown error"})`,
      );
    });

    const response = await page.goto(`${baseUrl}/`);
    expect(response?.status()).toBe(200);

    await expect(page.locator("header.shell-header")).toHaveCount(1);
    await expect(page.locator("main#main-content")).toHaveCount(1);
    await expect(page.locator("a.shell-skip-link")).toHaveCount(1);

    const hrefs = await page.locator("a[href]").evaluateAll((anchors) => {
      const urls = new Set<string>();

      for (const anchor of anchors) {
        const href = anchor.getAttribute("href")?.trim();
        if (!href) {
          continue;
        }

        const url = new URL(href, window.location.href);
        if (!["http:", "https:"].includes(url.protocol)) {
          continue;
        }
        if (url.origin !== window.location.origin) {
          continue;
        }

        url.hash = "";
        urls.add(url.href);
      }

      return [...urls];
    });

    for (const href of hrefs) {
      const hrefResponse = await request.get(href);
      expect(
        hrefResponse.status(),
        `${app.name} local href ${href}`,
      ).toBe(200);
    }

    const versionResponse = await request.get(`${baseUrl}/version.json`);
    expect(versionResponse.status()).toBe(200);

    const expectedCommit = process.env.GITHUB_SHA
      ? process.env.GITHUB_SHA.slice(0, 7)
      : expectedLocalCommit(app.name);

    if (expectedCommit === undefined) {
      test.info().annotations.push({
        type: "skip",
        description: "version.json commit could not be determined",
      });
    } else {
      const version = (await versionResponse.json()) as {
        commit?: string | null;
      };
      expect(version.commit).toBe(expectedCommit);
    }

    const robotsResponse = await request.get(`${baseUrl}/robots.txt`);
    expect(robotsResponse.status()).toBe(200);
    expect(await robotsResponse.text()).not.toContain("Disallow: /");

    const sitemapResponse = await request.get(`${baseUrl}/sitemap.xml`);
    expect(sitemapResponse.status()).toBe(200);
    expect((await sitemapResponse.text()).startsWith("<?xml")).toBe(true);

    if (app.name === "vimalmenon") {
      const adminResponse = await request.get(`${baseUrl}/admin`);
      expect(adminResponse.status()).toBe(200);

      const adminHtml = await adminResponse.text();
      const robotsMeta = [...adminHtml.matchAll(/<meta\b[^>]*>/gi)]
        .map(([tag]) => tag)
        .find((tag) => /\bname=["']robots["']/i.test(tag));

      expect(robotsMeta).toBeDefined();

      const content = robotsMeta?.match(/\bcontent=["']([^"']*)["']/i)?.[1];
      const directives = content
        ?.split(",")
        .map((directive) => directive.trim().toLowerCase());

      expect(directives).toEqual(
        expect.arrayContaining(["noindex", "nofollow"]),
      );
    }

    expect(consoleErrors).toEqual([]);
    expect(failedRequests).toEqual([]);
  });
}
