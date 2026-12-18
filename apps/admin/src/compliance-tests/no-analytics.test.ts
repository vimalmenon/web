// @vitest-environment node

// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { existsSync, readFileSync } from 'node:fs';
// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ANALYTICS_PATTERN = /gtag|googletagmanager|plausible|umami|goatcounter/i;

describe('no third-party analytics scripts in served admin HTML', () => {
  it('source index.html template contains no analytics script references', () => {
    const sourcePath = fileURLToPath(new URL('../../index.html', import.meta.url));
    const sourceHtml = readFileSync(sourcePath, 'utf8');
    expect(sourceHtml).not.toMatch(ANALYTICS_PATTERN);
  });

  it('built dist/index.html contains no analytics script references (when present)', () => {
    const distPath = fileURLToPath(new URL('../../dist/index.html', import.meta.url));
    if (!existsSync(distPath)) return;

    const distHtml = readFileSync(distPath, 'utf8');
    expect(distHtml).not.toMatch(ANALYTICS_PATTERN);
  });
});
