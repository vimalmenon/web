# Component Migration Recommender

Scans custom components in `apps/admin/src/components/` and compares them against the shadcn/ui component catalog. Outputs prioritized migration recommendations with effort estimates.

## Usage

```bash
node scripts/recommend-component-migrations.mjs
```

Output is written to `docs/component-migration-recommendations.json`.

## What it does

- **Compares** custom components against the known shadcn/ui catalog (Accordion, Alert, Avatar, Badge, Breadcrumb, Button, Card, Checkbox, DataTable, Dialog, Input, Label, Popover, Progress, Select, Separator, Skeleton, Switch, Table, Tabs, Textarea, Tooltip, ...)
- **Scores similarity** (0–100%) using name match, standard React/className shape, and API conventions (`variant`/`size` props). Only candidates ≥80% are recommended.
- **Prioritizes by usage frequency** — counts how many files import each component across `apps/admin/src/`; most-imported candidates come first.
- **Estimates effort** — S (1–2h) for <60 lines, M (2–4h) for <150 lines, L (4–8h) above; adds `+ tests` when usage ≥20.
- **Tracks migration progress** — components already built on shadcn/radix primitives (Dialog, DropdownMenu, Tooltip, Popover, ...) are listed under `alreadyMigrated`, not recommended again.
- **Skips domain-specific components** — StoryRow, PONav, StorySpecs, KpiStrip, PageHeader, ErrorNote, EmptyNote, ProfileBadge, etc. are never recommended for migration.

## Output format

```json
{
  "generated": "2026-12-25T23:30:00.000Z",
  "summary": {
    "totalComponentsScanned": 101,
    "candidates": 13,
    "alreadyMigrated": 4,
    "skippedDomainSpecific": 31,
    "topPriority": [
      {
        "name": "Badge",
        "usage": 107,
        "similarity": 95,
        "effort": "L (4-8h) + tests"
      }
    ]
  },
  "recommendations": [
    {
      "name": "Badge",
      "path": "ui/internal/primitives.tsx",
      "lines": 170,
      "similarity": 95,
      "usage": 107,
      "effort": "L (4-8h) + tests",
      "priority": 101.65,
      "shadcnEquivalent": "Badge",
      "shadcnPackage": null,
      "category": "display",
      "suggestedStory": "Migrate custom Badge to shadcn/ui Badge"
    }
  ],
  "alreadyMigrated": [
    {
      "name": "Dialog",
      "path": "ui/dialog.tsx",
      "lines": 210,
      "note": "Already shadcn/radix-based"
    }
  ],
  "skippedDomainSpecific": [
    { "name": "StoryRow", "path": "ui/StoryRow.tsx", "lines": 251 }
  ]
}
```

## Use cases

- **Planning** — know which UI primitives are worth replacing with shadcn/ui
- **Prioritization** — start with the most-imported components (highest leverage)
- **Progress tracking** — `alreadyMigrated` shows what has landed already
- **Story generation** — each recommendation carries a `suggestedStory` title and effort estimate

## Related

- COM-14 — Component migration recommender
- COM-11 — Component inventory scanner
- COM-15 — Responsive design issue detector
