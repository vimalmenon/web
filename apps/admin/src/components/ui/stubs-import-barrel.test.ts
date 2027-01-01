// @vitest-environment node

// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const uiDirectory = new URL('./', import.meta.url);
const barrel = new URL('./index.tsx', import.meta.url);
const barrelSource: string = readFileSync(barrel, 'utf8');
const sharedNames = [
  ...Array.from(barrelSource.matchAll(/^export function (\w+)/gm), ([, name]) => name),
  ...Array.from(
    barrelSource.matchAll(/^export \{([^}]+)\}(?:\s+from\s+['"]\.\/[^'"]+['"])?;/gm)
  ).flatMap(([, specifiers]) => importedNames(specifiers)),
].sort();

function localName(specifier: string): string {
  return specifier.replace(/^.*\s+as\s+/, '').trim();
}

function parseImports(source: string): { specifiers: string; path: string }[] {
  return Array.from(
    source.matchAll(/^import\s+(?:type\s+)?([^'";]+?)\s+from\s+['"]([^'"]+)['"];?/gm)
  )
    .filter(([statement]) => !/^import\s+type\s+/.test(statement))
    .map(([, specifiers, path]) => ({ specifiers, path }));
}

function importedNames(specifiers: string): string[] {
  return specifiers
    .replace(/[{}]/g, '')
    .split(',')
    .map((specifier) => specifier.trim())
    .filter((specifier) => specifier && !/^type\s+/.test(specifier))
    .map(localName);
}

function definedValueNames(source: string): string[] {
  return Array.from(
    source.matchAll(
      /(?:^|\n)\s*(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function|const|class)\s+([A-Z][A-Za-z0-9]*)/g
    ),
    ([, name]) => name
  );
}

function ownedExports(source: string): string[] {
  return Array.from(
    source.matchAll(
      /export\s+(?:default\s+)?(?:async\s+)?(?:function|const|class)\s+([A-Z][A-Za-z0-9]*)/g
    ),
    ([, name]) => name
  );
}

function findLocalDuplicateComponents(
  source: string,
  owned: Set<string>,
  sharedNames: readonly string[]
): string[] {
  return definedValueNames(source)
    .filter((name) => sharedNames.includes(name) && !owned.has(name))
    .sort();
}

function findNonBarrelSharedImports(
  source: string,
  sharedNames: readonly string[],
  owned: Set<string>
): string[] {
  return parseImports(source)
    .filter(({ path }) => path.startsWith('./') && path !== './index')
    .flatMap(({ specifiers, path }) =>
      importedNames(specifiers.replace(/\s+as\s+\w+/g, ''))
        .filter((name) => sharedNames.includes(name) && !owned.has(name))
        .map((name) => `import ${name} from barrel ./index instead of ${path}`)
    );
}

function jsxUsageNames(source: string): string[] {
  return Array.from(source.matchAll(/<([A-Z][A-Za-z0-9]*)\b/g), ([, name]) => name);
}

function barrelImportNames(source: string): string[] {
  return parseImports(source)
    .filter(({ path }) => path === './index')
    .flatMap(({ specifiers }) => importedNames(specifiers))
    .sort();
}

it('barrel exports the expected shared stub components', () => {
  expect(sharedNames).toEqual(
    [
      'AdminPageShell',
      'Avatar',
      'Badge',
      'Breadcrumb',
      'BreadcrumbEllipsis',
      'BreadcrumbItem',
      'BreadcrumbLink',
      'BreadcrumbList',
      'BreadcrumbPage',
      'BreadcrumbSeparator',
      'Button',
      'Calendar',
      'Card',
      'ClearableInput',
      'DataTable',
      'DateInput',
      'DatePicker',
      'Dialog',
      'DialogClose',
      'DialogContent',
      'DialogDescription',
      'DialogFooter',
      'DialogHeader',
      'DialogOverlay',
      'DialogPortal',
      'DialogTitle',
      'DialogTrigger',
      'DismissibleActivable',
      'DropdownMenu',
      'DropdownMenuContent',
      'DropdownMenuGroup',
      'DropdownMenuItem',
      'DropdownMenuLabel',
      'DropdownMenuPortal',
      'DropdownMenuSeparator',
      'DropdownMenuTrigger',
      'EmptyNote',
      'ErrorNote',
      'FailureRow',
      'Input',
      'KpiStrip',
      'LiveRegion',
      'MobileFilterSheet',
      'PONav',
      'PageHeader',
      'ReadinessIndicator',
      'RelatedLinks',
      'Select',
      'ShadcnBreadcrumb',
      'Skeleton',
      'StoriesNav',
      'StoryRow',
      'StorySpecs',
      'SummaryBlock',
      'TabLinks',
      'Tabs',
      'Textarea',
      'TextareaPrimitive',
      'Tooltip',
      'TooltipContent',
      'TooltipProvider',
      'TooltipTrigger',
      'TriageGapCallout',
      'badgeVariants',
    ].sort()
  );
});

it('every ui stub imports shared components from the barrel and defines no local duplicates', () => {
  const barrelImportsByFile: Record<string, string[]> = {};
  const entries: { name: string; isFile(): boolean }[] = readdirSync(uiDirectory, {
    withFileTypes: true,
  });
  const stubFiles = entries.filter(
    (entry) =>
      entry.isFile() &&
      entry.name !== 'index.tsx' &&
      entry.name.endsWith('.tsx') &&
      !/\.(?:test|spec)\.tsx$/.test(entry.name)
  );

  expect(stubFiles.length).toBeGreaterThanOrEqual(12);
  for (const { name } of stubFiles) {
    const file = new URL(name, uiDirectory);
    const source: string = readFileSync(file, 'utf8');
    const owned = new Set(ownedExports(source));
    const barrelImports = barrelImportNames(source);

    expect(findLocalDuplicateComponents(source, owned, sharedNames), file.pathname).toEqual([]);
    // Breadcrumb.tsx is a wrapper with custom routing logic that imports primitives from breadcrumb-primitives
    // (not the barrel) to avoid circular dependencies, so exclude it from these checks.
    if (name !== 'Breadcrumb.tsx') {
      expect(findNonBarrelSharedImports(source, sharedNames, owned), file.pathname).toEqual([]);
      for (const jsxName of jsxUsageNames(source)) {
        if (sharedNames.includes(jsxName) && !owned.has(jsxName)) {
          expect(barrelImports, file.pathname).toContain(jsxName);
        }
      }
    }

    if (barrelImports.length > 0) barrelImportsByFile[name] = barrelImports;
  }

  expect(barrelImportsByFile).toEqual({
    'Button.tsx': ['Button'],
    'Card.tsx': ['Card'],
    'DataTable.tsx': ['EmptyNote', 'ErrorNote', 'Select', 'Skeleton'],
    'FailureRow.tsx': ['Badge', 'Button', 'Card', 'EmptyNote', 'ErrorNote'],
    'KpiStrip.tsx': ['Card'],
    'MobileFilterSheet.tsx': [
      'Dialog',
      'DialogClose',
      'DialogContent',
      'DialogHeader',
      'DialogTitle',
      'DialogTrigger',
    ],
    'PONav.tsx': ['TabLinks'],
    'ReadinessIndicator.tsx': ['Badge'],
    'StoriesNav.tsx': ['TabLinks'],
    'StoryRow.tsx': ['Badge'],
    'StorySpecs.tsx': ['Button', 'Input'],
    'SummaryBlock.tsx': ['Card'],
    'date-picker.tsx': ['Calendar'],
  });
});

it('stub spec files import the components under test from the barrel', () => {
  for (const [name, components] of Object.entries({
    'first-group.stubs.test.tsx': ['Badge', 'Button', 'Card'],
    'notes.stubs.test.tsx': ['EmptyNote', 'ErrorNote', 'PageHeader'],
  })) {
    const file = new URL(name, uiDirectory);
    const source: string = readFileSync(file, 'utf8');

    expect(barrelImportNames(source), file.pathname).toEqual(expect.arrayContaining(components));
    expect(findLocalDuplicateComponents(source, new Set(), sharedNames), file.pathname).toEqual([]);
  }
});

it('detects a stub that reimplements a shared component locally', () => {
  const source = `import { Badge } from './index';
export function StoryRow(){ return <Badge>ok</Badge>; }
function Card(){ return null; }
const Button = () => null;`;

  expect(findLocalDuplicateComponents(source, new Set(['StoryRow']), sharedNames)).toEqual([
    'Button',
    'Card',
  ]);
  expect(
    findLocalDuplicateComponents(
      'export function Badge() { return null; }',
      new Set(['KpiStrip']),
      sharedNames
    )
  ).toEqual(['Badge']);
});

it('detects a stub that imports a shared component directly from a sibling', () => {
  expect(
    findNonBarrelSharedImports(
      "import { TabLinks } from './Tabs';",
      sharedNames,
      new Set(['PONav'])
    )
  ).toEqual(['import TabLinks from barrel ./index instead of ./Tabs']);
});
