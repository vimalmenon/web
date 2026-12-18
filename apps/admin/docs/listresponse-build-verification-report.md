# Admin ListResponse unwrap, barrel export sort, and coverage verification (COM-2096)

Date: 2026-12-18
Repo: `vimalmenon/web` @ `7f48c54`

## Admin build + ListResponse unwrapping

```text
$ npm run build:admin
✓ built in 11.93s
exit code: 0

$ cd apps/admin && npx vitest run src/lib/api.test.ts src/lib/helios.test.ts
 Test Files  2 passed (2)
      Tests  27 passed (27)
exit code: 0
```

The admin API choke point `apps/admin/src/lib/api.ts` exposes `unwrapListResponse<T>(value)`
(accepts `{ items: T[] }` FastAPI `*ListResponse` payloads or bare arrays) and `apps/admin/src/lib/helios.ts`
uses it for every list endpoint (`getRecentActivity`, `getBacklog`, `getCaptureStatus`, `getUxSuggestions`,
`getStoryFeatureStories`, `listQuestions`, `listItems`, code analysis/suggestions, screenshots, design
reviews, push subscriptions, notifications, service proposals, decomposition reports, etc.).
`api.test.ts` + `helios.test.ts` (27 tests) pass, and the production build completes cleanly (exit 0).

## Barrel export sorting (oxlint sort/exports)

```text
$ npx oxlint --format json . | filter code == sort(exports)
sort(exports) diagnostics: 0

$ npm run lint -w @repo/admin
> oxlint --max-warnings 5 src
exit code: 0
```

No `sort(exports)` diagnostics remain (packages/shell barrel was fixed in COM-1952 and
`components/ui/index.tsx` remains sorted).

## Coverage for changed components

```text
$ cd apps/admin && npm run test:coverage -- src/components/ui/StoryRow.test.tsx
 Test Files  1 passed (1)
      Tests  38 passed (38)
StoryRow.tsx | 100% Stmts | 90.38% Branch | 100% Funcs | 100% Lines
exit code: 0
```

StoryRow coverage stays at 100% statements / 90.38% branches / 100% functions / 100% lines (>= 70% gate).
No source files were modified in this verification step; only this report is added.
