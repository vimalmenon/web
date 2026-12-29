# complianceReuseGaps OAuth scope matches (COM-238)

File: `apps/admin/src/compliance-tests/complianceReuseGaps.test.ts`

## Capture rule

Scope-related line matches are captured with the compliance test's
`captureScopeMatches()` rule: case-insensitive `scope` / `oauth` / `profile`
matches labeled `OAuth scope` when the line contains the `oauth` token,
otherwise `story scope`.

## OAuth scope matches

Every captured match in `complianceReuseGaps.test.ts` whose context indicates
OAuth scope:

| #   | File                                                          | Line | Context                                                                                               |
| --- | ------------------------------------------------------------- | ---- | ----------------------------------------------------------------------------------------------------- |
| 1   | `apps/admin/src/compliance-tests/complianceReuseGaps.test.ts` | 16   | `type ScopeMatchLabel = 'OAuth scope' \| 'story scope';`                                              |
| 2   | `apps/admin/src/compliance-tests/complianceReuseGaps.test.ts` | 30   | `const VALID_SCOPE_LABELS: readonly ScopeMatchLabel[] = ['OAuth scope', 'story scope'];`              |
| 3   | `apps/admin/src/compliance-tests/complianceReuseGaps.test.ts` | 40   | `return /\boauth\b/i.test(line) ? 'OAuth scope' : 'story scope';`                                     |
| 4   | `apps/admin/src/compliance-tests/complianceReuseGaps.test.ts` | 50   | `if (!/(?:scope\|oauth\|profile)/i.test(line)) return;`                                               |
| 5   | `apps/admin/src/compliance-tests/complianceReuseGaps.test.ts` | 71   | `expect(VALID_SCOPE_LABELS, \`${identity} label must be 'OAuth scope' or 'story scope'\`).toContain(` |
| 6   | `apps/admin/src/compliance-tests/complianceReuseGaps.test.ts` | 118  | `/OAuth scope.*story scope/`                                                                          |

## Exclusions

The other 24 captured scope-related matches in the file are `story scope`
contexts (no `oauth` token) and are excluded from this list.
