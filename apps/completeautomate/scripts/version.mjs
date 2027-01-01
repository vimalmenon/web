#!/usr/bin/env node
/**
 * Writes public/version.json before dev and build.
 *
 * Served as /version.json in the static export, so "what is actually deployed"
 * is one curl away instead of an inference from timestamps:
 *
 *   curl -s https://completeautomate.com/version.json
 *
 * Regenerated on every build — never commit it (see .gitignore).
 */
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const appDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(join(appDir, 'package.json'), 'utf8'));

/** Prefer the CI commit; fall back to git, then to null. */
function commit() {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA.slice(0, 7);
  try {
    return execSync('git rev-parse --short HEAD', { cwd: appDir, encoding: 'utf8' }).trim();
  } catch {
    return null;
  }
}

const version = {
  version: pkg.version,
  project: 'completeautomate.com',
  commit: commit(),
  builtAt: new Date().toISOString(),
};

const out = join(appDir, 'public', 'version.json');
writeFileSync(out, `${JSON.stringify(version, null, 2)}\n`);
console.log(`version.json: ${version.project} ${version.version} @ ${version.commit ?? 'unknown'}`);
