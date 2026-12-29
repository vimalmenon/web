# complianceReuseGaps OAuth scope matches (COM-238, labeled COM-239)

File: `apps/admin/src/compliance-tests/complianceReuseGaps.test.ts`

## Capture rule

Scope-related line matches are captured with the compliance test's
`captureScopeMatches()` rule: case-insensitive `scope` / `oauth` / `profile`
matches labeled `OAuth scope` when the line contains the `oauth` token,
otherwise `story scope`.

## Labeled OAuth scope matches

Every captured match in `complianceReuseGaps.test.ts` whose context indicates
OAuth scope is listed below with an explicit `OAuth scope` label, file path,
and line number:

| #   | File                                                          | Line | Label         | Context                                                                                               |
| --- | ------------------------------------------------------------- | ---- | ------------- | ----------------------------------------------------------------------------------------------------- |
| 1   | `apps/admin/src/compliance-tests/complianceReuseGaps.test.ts` | 16   | `OAuth scope` | `type ScopeMatchLabel = 'OAuth scope' \| 'story scope';`                                              |
| 2   | `apps/admin/src/compliance-tests/complianceReuseGaps.test.ts` | 30   | `OAuth scope` | `const VALID_SCOPE_LABELS: readonly ScopeMatchLabel[] = ['OAuth scope', 'story scope'];`              |
| 3   | `apps/admin/src/compliance-tests/complianceReuseGaps.test.ts` | 40   | `OAuth scope` | `return /\boauth\b/i.test(line) ? 'OAuth scope' : 'story scope';`                                     |
| 4   | `apps/admin/src/compliance-tests/complianceReuseGaps.test.ts` | 50   | `OAuth scope` | `if (!/(?:scope\|oauth\|profile)/i.test(line)) return;`                                               |
| 5   | `apps/admin/src/compliance-tests/complianceReuseGaps.test.ts` | 71   | `OAuth scope` | `expect(VALID_SCOPE_LABELS, \`${identity} label must be 'OAuth scope' or 'story scope'\`).toContain(` |
| 6   | `apps/admin/src/compliance-tests/complianceReuseGaps.test.ts` | 118  | `OAuth scope` | `/OAuth scope.*story scope/`                                                                          |

## Exclusions

The other 24 captured scope-related matches in the file are `story scope`
contexts (no `oauth` token) and are excluded from this list.
