# COM-105 — Scope-related identifier inventory in complianceResponsive.test.tsx

Target file: `apps/admin/src/compliance-tests/complianceResponsive.test.tsx`

Each row lists the line number, the surrounding line context, the matched identifier, and the classification (story scope vs OAuth scope). In this file every scope-related identifier is **story scope** — it refers to the product/profile scope used by the Oracle scope store, the active-profile context, and the scope-allocation UI. No OAuth/authentication scope identifiers appear in this file.

## Inventory

| # | Line | Context | Identifier | Label |
|---|------|---------|------------|-------|
| 1 | 6 | `import ScopeAllocationProposals from '../components/ScopeAllocationProposals';` | `ScopeAllocationProposals` | story scope |
| 2 | 7 | `import { listAllocationProposals } from '../lib/oracle';` | `listAllocationProposals` | story scope |
| 3 | 9 | `import * as activeProfile from '../lib/activeProfile';` | `activeProfile` | story scope |
| 4 | 13 | `listAllocationProposals: vi.fn(),` | `listAllocationProposals` | story scope |
| 5 | 14 | `applyAllocationProposal: vi.fn(),` | `applyAllocationProposal` | story scope |
| 6 | 15 | `rejectAllocationProposal: vi.fn(),` | `rejectAllocationProposal` | story scope |
| 7 | 187 | `vi.mocked(listAllocationProposals).mockResolvedValue([` | `listAllocationProposals` | story scope |
| 8 | 206 | `render(<ScopeAllocationProposals isAdmin onApplied={vi.fn()} />);` | `ScopeAllocationProposals` | story scope |
| 9 | 219 | `describe('feature flow without profile scope', () => {` | `profile scope` (test name) | story scope |
| 10 | 220 | `it('renders the feature flow when profile scope is omitted', async () => {` | `profile scope` (test name) | story scope |
| 11 | 222 | `vi.spyOn(activeProfile, 'useOptionalActiveProfile').mockReturnValue(null);` | `activeProfile` / `useOptionalActiveProfile` | story scope |
| 12 | 249 | `it('keeps existing scope-present feature flow filtering working', async () => {` | `scope-present` (test name) | story scope |
| 13 | 251 | `vi.spyOn(activeProfile, 'useOptionalActiveProfile').mockReturnValue({` | `activeProfile` / `useOptionalActiveProfile` | story scope |
| 14 | 252 | `activeProfile: 'completeautomate',` | `activeProfile` | story scope |
| 15 | 253 | `serverActiveProfile: 'completeautomate',` | `serverActiveProfile` | story scope |
| 16 | 254 | `profiles: [` | `profiles` (scope profiles) | story scope |
| 17 | 258 | `scope_text: '',` | `scope_text` | story scope |
| 18 | 259 | `in_scope: ['SEO'],` | `in_scope` | story scope |
| 19 | 260 | `out_of_scope: [],` | `out_of_scope` | story scope |
| 20 | 269 | `setActiveProfile: vi.fn(),` | `setActiveProfile` | story scope |

## Summary

- **Total scope-related matches:** 20
- **Story scope:** 20
- **OAuth scope:** 0
- **Source files modified:** none (this is an inventory document)

### Classification notes

- **Story scope** covers the product/profile scope system: the Oracle scope store (`scope_text`, `in_scope`, `out_of_scope`), the active-profile context (`activeProfile`, `serverActiveProfile`, `profiles`, `setActiveProfile`), and the scope-allocation UI (`ScopeAllocationProposals`, `listAllocationProposals`, `applyAllocationProposal`, `rejectAllocationProposal`).
- **OAuth scope** would cover authentication/authorization scopes (e.g. Cognito scopes, API scopes, `scope` query parameters on OAuth requests). None of these appear in `complianceResponsive.test.tsx`.
