# Component Inventory Scanner

Scans all React components in `apps/admin/src/components/` and generates a JSON inventory with classification, dependencies, and complexity metrics.

## Usage

```bash
node scripts/scan-components.mjs
```

Output is written to `docs/component-inventory.json`.

## What it does

- **Scans** all `.tsx` files in `apps/admin/src/components/` (excluding test files)
- **Classifies** components into three types:
  - `primitive` — simple, reusable UI elements (Button, Input, Badge, etc.)
  - `composite` — components that compose multiple primitives (DataTable, StoryRow, etc.)
  - `domain-specific` — components tied to specific business logic
- **Tracks dependencies** — counts imports and lists import paths
- **Flags complexity** — marks components with >200 lines as `high`, >100 as `medium`, else `low`
- **Detects duplicates** — identifies components with similar names (e.g., `StoryCard` vs `StoryList`)

## Output format

```json
{
  "generated": "2026-12-25T22:54:48.392Z",
  "summary": {
    "total": 82,
    "byType": {
      "primitive": 27,
      "composite": 3,
      "domain-specific": 52
    },
    "byComplexity": {
      "low": 40,
      "medium": 18,
      "high": 24
    },
    "avgLines": 163,
    "avgImports": 3,
    "highComplexity": [...]
  },
  "components": [
    {
      "name": "Button",
      "type": "primitive",
      "lines": 45,
      "imports": 2,
      "importPaths": ["react", "./ui"],
      "complexity": "low",
      "path": "ui/Button.tsx"
    }
  ],
  "duplicates": [
    {
      "base": "story",
      "variants": ["StoryCard", "StoryList", "StoryRow"]
    }
  ]
}
```

## Classification heuristics

Components are classified using a combination of:

1. **Known lists** — hardcoded sets of primitive and composite component names
2. **Import analysis** — components importing from `ui/` with many imports are likely composite
3. **Size heuristics** — small components (<100 lines, <3 imports) are likely primitive

## Use cases

- **Refactoring** — identify high-complexity components that need splitting
- **Dependency analysis** — understand what imports what
- **Duplicate detection** — find similar components that could be consolidated
- **Documentation** — maintain an up-to-date component inventory

## Related

- COM-11 — Build component inventory scanner
