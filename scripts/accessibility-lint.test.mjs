import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";

const lintScript = new URL("./accessibility-lint.mjs", import.meta.url)
  .pathname;

function lint(files) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "a11y-lint-"));
  for (const [name, contents] of Object.entries(files)) {
    const filePath = path.join(directory, name);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, contents);
  }
  return spawnSync(process.execPath, [lintScript, directory], {
    encoding: "utf8",
  });
}

test("flags every WCAG static audit violation category", () => {
  const result = lint({
    "sample.tsx": [
      '<img src="x.png" />',
      "<div onClick={() => {}}>click</div>",
      "<button></button>",
      '<a href="/x"></a>',
      '<div tabindex="3" />',
      '<input type="text" />',
      '<button aria-hidden="true"></button>',
      '<div className="focus:outline-none" />',
    ].join("\n"),
  });
  assert.equal(result.status, 1);
  assert.match(result.stdout, /image missing alt attribute/);
  assert.match(
    result.stdout,
    /clickable non-interactive element without keyboard support/,
  );
  assert.match(result.stdout, /button without accessible text/);
  assert.match(result.stdout, /link without accessible text/);
  assert.match(result.stdout, /tabindex > 0 \(keyboard navigation trap\)/);
  assert.match(result.stdout, /form input without associated label/);
  assert.match(result.stdout, /aria-hidden="true" on focusable element/);
  assert.match(result.stdout, /missing focus indicator/);
});

test("accepts valid focus indicators, labelled controls and component primitives", () => {
  const result = lint({
    "valid.tsx": [
      '<img src="x.png" alt="logo" />',
      '<button aria-label="Save"></button>',
      '<a href="/x" aria-label="Home"></a>',
      '<input type="text" aria-label="Name" />',
      '<button className="focus:outline-none focus-visible:ring-2">Save</button>',
      '<Button><span aria-hidden="true" /></Button>',
      '<button aria-label="Close" className="focus:outline-none focus-visible:outline-2 focus-visible:outline-primary"></button>',
    ].join("\n"),
    "sample.test.tsx": '<button></button>\n<div tabindex="2" />\n',
  });
  assert.equal(result.status, 0, result.stdout);
  assert.match(result.stdout, /Accessibility lint: 0 violation\(s\)/);
});
