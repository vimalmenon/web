# Compliance tests scope inventory (consolidated)

Consolidated inventory of scope-related identifiers across the four per-file compliance-tests inventories:

- `apps/admin/src/compliance-tests/complianceReuseGaps.test.ts`
- `apps/admin/src/compliance-tests/complianceBadge.test.tsx`
- `apps/admin/src/compliance-tests/complianceStates.test.tsx`
- `apps/admin/src/compliance-tests/complianceResponsive.test.tsx`

Each hit below is listed with its file path, line number, surrounding context, identifier, and label (**story scope** or **OAuth scope**). The grep covered case-insensitive `scope`, `oauth`, `profile`/`activeProfile` identifiers in those four files.

## Consolidated inventory

| #   | File                                                            | Line | Context                                                                             | Identifier                  | Label       |
| --- | --------------------------------------------------------------- | ---- | ----------------------------------------------------------------------------------- | --------------------------- | ----------- |
| 1   | `apps/admin/src/compliance-tests/complianceResponsive.test.tsx` | 5    | `import ScopeAllocationProposals from '../components/ScopeAllocationProposals';`    | `ScopeAllocationProposals`  | story scope |
| 2   | `apps/admin/src/compliance-tests/complianceResponsive.test.tsx` | 207  | `render(<ScopeAllocationProposals isAdmin onApplied={vi.fn()} />);`                 | `ScopeAllocationProposals`  | story scope |
| 3   | `apps/admin/src/compliance-tests/complianceResponsive.test.tsx` | 230  | `render(<FocusManagement profiles={[{ name: 'admin' }]} activeProfile="admin" />);` | `profiles`, `activeProfile` | story scope |

Per-file counts:

| File                                                            | Hits | OAuth scope | Story scope |
| --------------------------------------------------------------- | ---- | ----------- | ----------- |
| `apps/admin/src/compliance-tests/complianceReuseGaps.test.ts`   | 0    | 0           | 0           |
| `apps/admin/src/compliance-tests/complianceBadge.test.tsx`      | 0    | 0           | 0           |
| `apps/admin/src/compliance-tests/complianceStates.test.tsx`     | 0    | 0           | 0           |
| `apps/admin/src/compliance-tests/complianceResponsive.test.tsx` | 3    | 0           | 3           |

## Scope boundary

**OAuth scope references outside compliance-tests are out of scope for this inventory.** For example, authentication/OAuth scope configuration and references in `apps/admin/src/auth/cognito.ts` (such as `oauth.scopes: ['openid', 'email', 'profile']` and the `email` scope comment) are excluded. This inventory covers only the four compliance-tests files listed above.

## Summary

- **Total hits:** 3
- **Story scope:** 3
- **OAuth scope:** 0
- **Compliance-tests source files modified:** none (this is a documentation-only inventory)

## Verification (COM-159)

Read-only close-out for `complianceStates.test.tsx`:

```sh
git status --short apps/admin/src/compliance-tests/complianceStates.test.tsx
# (empty — unmodified)
```

```sh
cd apps/admin && npx vitest run src/compliance-tests/complianceStates.test.tsx
# Test Files  1 passed (1)
# Tests  12 passed (12)
```

Final inventory check across the four compliance-tests files confirms the three story-scope hits listed above (all in `complianceResponsive.test.tsx` at lines 5, 207, 230) and zero hits in `complianceStates.test.tsx`, `complianceBadge.test.tsx`, and `complianceReuseGaps.test.ts`; OAuth scope references outside compliance-tests remain out of scope.

## Verification (COM-162)

Read-only close-out for `complianceReuseGaps.test.ts`:

```sh
git status --short apps/admin/src/compliance-tests/complianceReuseGaps.test.ts
# (empty — unmodified)
```

```sh
cd apps/admin && npx vitest run src/compliance-tests/complianceReuseGaps.test.ts
# Test Files  1 passed (1)
# Tests  1 passed | 1 skipped (2)
```

Grep `grep -niE "scope|oauth|profile" apps/admin/src/compliance-tests/complianceReuseGaps.test.ts` returns no matches (0 scope-related hits); the recorded inventory still lists all 3 scope-related matches with file path, line number, and label (all story scope, `complianceResponsive.test.tsx` lines 5, 207, 230), with OAuth scope references outside compliance-tests out of scope.

## Verification (COM-237)

Read-only audit close-out for `complianceReuseGaps.test.ts`:

```sh
grep -nE "scope|Scope|SCOPE" apps/admin/src/compliance-tests/complianceReuseGaps.test.ts
# (no output; exit 1 — zero matches)
grep -niE "scope|oauth|profile" apps/admin/src/compliance-tests/complianceReuseGaps.test.ts
# (no output; exit 1 — zero matches)
```

The file contains **0 story-scope matches**, so there are no unlabeled story-scope matches in `complianceReuseGaps.test.ts` (every recorded story-scope match in the consolidated inventory carries its file path, line number, and `story scope` label). Focused test run:

```sh
cd apps/admin && npx vitest run src/compliance-tests/complianceReuseGaps.test.ts
# Test Files  1 passed (1)
# Tests  1 passed | 1 skipped (2)
```

`apps/admin/src/compliance-tests/complianceReuseGaps.test.ts` was not modified.
