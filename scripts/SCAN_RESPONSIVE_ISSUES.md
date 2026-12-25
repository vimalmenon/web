# Responsive Design Issue Detector

Scans React components for responsive design issues and generates a JSON report with actionable suggestions.

## Usage

```bash
node scripts/scan-responsive-issues.mjs
```

Output is written to `docs/responsive-issues.json`.

## What it detects

### High severity
- **Hardcoded widths** — `w-[500px]`, `min-w-[500px]`, `width: 500px` that break on small screens
- **Small touch targets** — buttons/links without `min-h-11` (44px) for mobile
- **Potential overflow** — fixed widths without `overflow-hidden`, `truncate`, or `max-w-full`

### Medium severity
- **Hardcoded heights** — `h-[500px]`, `min-h-[500px]`, `height: 500px`
- **Small text** — `text-[10px]`, `text-[11px]`, `text-xs` (12px) that may be hard to read on mobile
- **Missing responsive classes** — components with layout classes but no `sm:`, `md:`, `lg:`, `xl:` variants

## Output format

```json
{
  "generated": "2026-12-25T23:04:15.932Z",
  "summary": {
    "totalFiles": 71,
    "totalIssues": 209,
    "byType": {
      "hardcoded_width": 2,
      "hardcoded_height": 0,
      "small_text": 154,
      "missing_responsive_classes": 20,
      "potential_overflow": 0,
      "small_touch_target": 33
    },
    "bySeverity": {
      "high": 35,
      "medium": 174,
      "low": 0
    }
  },
  "components": [
    {
      "name": "StorySpecs",
      "path": "ui/StorySpecs.tsx",
      "lines": 272,
      "issues": [
        {
          "type": "small_text",
          "value": "text-xs",
          "severity": "medium",
          "message": "Small text \"text-xs\" may be hard to read on mobile",
          "suggestion": "Use text-sm (14px) or larger for mobile readability"
        }
      ],
      "issueCount": 10
    }
  ],
  "storySuggestions": [
    {
      "component": "StorySpecs",
      "path": "ui/StorySpecs.tsx",
      "issueCount": 5,
      "issues": ["small_touch_target"],
      "suggestedStory": "Fix responsive issues in StorySpecs",
      "description": "Address 5 high-severity responsive design issues in StorySpecs"
    }
  ]
}
```

## Tailwind breakpoints

- `sm`: 640px (mobile landscape)
- `md`: 768px (tablet)
- `lg`: 1024px (desktop)
- `xl`: 1280px (large desktop)
- `2xl`: 1536px (extra large)

## Use cases

- **Pre-flight checks** — run before merging to catch responsive regressions
- **Refactoring** — identify components that need responsive improvements
- **Story generation** — auto-generate stories for high-severity issues
- **Accessibility** — ensure touch targets meet 44px minimum for mobile

## Related

- COM-15 — Responsive design issue detector
- COM-11 — Component inventory scanner
