// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import fs from 'node:fs';
// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import path from 'node:path';
// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { fileURLToPath } from 'node:url';
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';

const srcRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const interactiveRole =
  /^(button|link|menuitem|menuitemcheckbox|menuitemradio|tab|option|checkbox|radio|switch)$/;

function* extractOpeningTags(source: string, tagName: string) {
  const tagStart = new RegExp(`<${tagName}(?=[\\s/>])`, 'g');
  const assignment = /\s(onClick|role|tabIndex)\s*=\s*/y;

  for (const match of source.matchAll(tagStart)) {
    const start = match.index;
    const attributes = new Map<string, number>();
    let quote = '';
    let braceDepth = 0;

    for (let index = start + match[0].length; index < source.length; index++) {
      const char = source[index];
      if (quote) {
        if (char === '\\' && braceDepth > 0) index++;
        else if (char === quote) quote = '';
      } else if (char === '"' || char === "'" || (char === '`' && braceDepth > 0)) {
        quote = char;
      } else if (char === '{') {
        braceDepth++;
      } else if (char === '}') {
        braceDepth--;
      } else if (braceDepth === 0) {
        if (char === '>') {
          yield { start, tag: source.slice(start, index + 1), attributes };
          break;
        }
        assignment.lastIndex = index;
        const attribute = assignment.exec(source);
        if (attribute) attributes.set(attribute[1], assignment.lastIndex);
      }
    }
  }
}

function interactiveDivOnClickViolations(source: string) {
  const violations: { line: number; tag: string }[] = [];
  for (const { start, tag, attributes } of extractOpeningTags(source, 'div')) {
    if (!attributes.has('onClick')) continue;
    const roleStart = attributes.get('role');
    const tabIndexStart = attributes.get('tabIndex');
    const role = roleStart === undefined ? '' : /^(['"])(.*?)\1/.exec(source.slice(roleStart))?.[2];
    const tabIndex =
      tabIndexStart === undefined
        ? undefined
        : /^(?:(['"])\s*([+-]?\d+)\s*\1|\{\s*([+-]?\d+)\s*\})/.exec(source.slice(tabIndexStart));
    if (interactiveRole.test(role ?? '') || (tabIndex && Number(tabIndex[2] ?? tabIndex[3]) >= 0)) {
      violations.push({ line: source.slice(0, start).split('\n').length, tag });
    }
  }
  return violations;
}

function* tsxFiles(directory: string): Generator<string> {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory() && entry.name !== 'node_modules' && entry.name !== 'dist') {
      yield* tsxFiles(file);
    } else if (entry.isFile() && /(?<!\.(?:test|spec))\.tsx$/.test(entry.name)) {
      yield file;
    }
  }
}

function renderedInteractiveDivs(root: HTMLElement) {
  return Array.from(root.querySelectorAll('div')).filter((element) => {
    const tabIndex = element.getAttribute('tabindex')?.trim() ?? '';
    return (
      element.hasAttribute('onclick') ||
      interactiveRole.test(element.getAttribute('role') ?? '') ||
      (/^[+-]?\d+$/.test(tabIndex) && Number(tabIndex) >= 0)
    );
  });
}

afterEach(cleanup);

it('does not use clickable divs as interactive controls in admin source', () => {
  const violations = Array.from(tsxFiles(srcRoot)).flatMap((file) =>
    interactiveDivOnClickViolations(fs.readFileSync(file, 'utf8')).map((violation) => ({
      file: path.relative(srcRoot, file),
      ...violation,
    }))
  );
  expect(violations).toEqual([]);
});

it('finds clickable controls, including multiline tags, but allows dialog backdrops', () => {
  const singleLine = '<div role="button" tabIndex={0} onClick={() => {}}>';
  expect(interactiveDivOnClickViolations(`${singleLine}x</div>`)).toEqual([
    { line: 1, tag: singleLine },
  ]);

  const multiline = '<div\n  role="button"\n  onClick={() => {\n    doThing();\n  }}\n>';
  expect(interactiveDivOnClickViolations(`\n${multiline}`)).toEqual([{ line: 2, tag: multiline }]);

  const focusable = '<div tabIndex="0" onClick = {open}>';
  expect(interactiveDivOnClickViolations(focusable)).toEqual([{ line: 1, tag: focusable }]);
  expect(interactiveDivOnClickViolations('<div role="dialog" onClick={close}>')).toEqual([]);
  expect(interactiveDivOnClickViolations('<divider role="button" onClick={open}>')).toEqual([]);
});

it('finds rendered interactive divs without treating a backdrop as a control', () => {
  const { container, rerender } = render(
    <div role="button" tabIndex={0} onClick={() => undefined}>
      Probe
    </div>
  );
  expect(renderedInteractiveDivs(container)).toHaveLength(1);

  rerender(
    <>
      <div role="dialog" onClick={() => undefined}>
        Dialog
      </div>
    </>
  );
  expect(renderedInteractiveDivs(container)).toEqual([]);
});
