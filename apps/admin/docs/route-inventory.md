# Admin route and page inventory

Living baseline for the admin route/page audit epic. The machine-readable source of truth is [`apps/admin/route-inventory.json`](../route-inventory.json); this document records the same baseline with per-page classification, owner, and target destination so future admin pages are added against a known inventory. Audit story: **COM-908** (referenced by the admin route/page audit epic).

## Maintenance

When adding, consolidating, redirecting, or retiring an admin page:

1. Add live routes in `apps/admin/src/App.tsx` and legacy aliases in `apps/admin/src/routes/redirects.tsx`.
2. Add or update the matching entry in [`apps/admin/route-inventory.json`](../route-inventory.json) with `path`, `navGroup`, `classification`, `owner`, and `target` (required for `merge` and `redirect`).
3. Update the inventory table in this document in the same change.
4. Run `node scripts/route-inventory-check.mjs` from the repository root and confirm it reports all routes classified. The [checker](../../../scripts/route-inventory-check.mjs) also enforces a non-empty owner on every entry; `npx vitest run src/routes/routeInventory.test.ts` verifies this document stays in sync with the manifest.

## Classifications

| Classification | Meaning                                     | Target required                           |
| -------------- | ------------------------------------------- | ----------------------------------------- |
| `keep`         | Page stays live at its route.               | No; destination is the live route itself. |
| `merge`        | Page is consolidated into another page.     | Yes; the destination page route.          |
| `redirect`     | Legacy URL forwards to the canonical route. | Yes; must match `redirects.tsx`.          |
| `retire`       | Page is removed without a replacement.      | No; destination is `—`.                   |

## Owners

- **Admin Platform** — dashboard/overview surfaces (`/`, `/about`, `/analytics`, `/features`, `/knowledge-hub`, `/wiki`).
- **Product Owner** — `/stories/**` and `/product-owner/**` story planning and delivery screens.
- **AI Team** — `/agents/**`, agent tool pages, and legacy agent aliases.
- **Observability** — `/observability` hub and all cluster monitoring/logging/alerting pages.
- **Workspace** — `/leads/**`, `/work/messages/**`, `/notifications`, and `/portfolio`.

## Inventory

Current baseline: **61 keep, 16 redirect, no merge or retire entries** (77 routes total).

| Route                                  | Nav group     | Classification | Owner          | Target/destination                       |
| -------------------------------------- | ------------- | -------------- | -------------- | ---------------------------------------- |
| `/`                                    | Overview      | keep           | Admin Platform | /                                        |
| `/about`                               | Overview      | keep           | Admin Platform | /about                                   |
| `/activity`                            | Observability | keep           | Observability  | /activity                                |
| `/agents`                              | AI Team       | keep           | AI Team        | /agents                                  |
| `/agents/:id`                          | AI Team       | keep           | AI Team        | /agents/:id                              |
| `/agents/org-chart`                    | AI Team       | redirect       | AI Team        | /agents?tab=org-chart                    |
| `/alerts`                              | Observability | keep           | Observability  | /alerts                                  |
| `/analytics`                           | Overview      | keep           | Admin Platform | /analytics                               |
| `/anomalies`                           | Observability | keep           | Observability  | /anomalies                               |
| `/infrastructure/services`             | Observability | keep           | Observability  | /infrastructure/services                 |
| `/infrastructure/architecture`         | Observability | keep           | Observability  | /infrastructure/architecture             |
| `/ask`                                 | AI Team       | redirect       | AI Team        | /sophia-qa?section=sophia                |
| `/blog-writer`                         | AI Team       | redirect       | AI Team        | /agents?tab=blog-writer                  |
| `/team`                                | AI Team       | keep           | AI Team        | /team                                    |
| `/chat`                                | Overview      | keep           | Admin Platform | /chat                                    |
| `/team/code-analyst`                   | AI Team       | keep           | AI Team        | /team/code-analyst                       |
| `/content-strategy`                    | AI Team       | keep           | AI Team        | /content-strategy                        |
| `/features`                            | Overview      | keep           | Admin Platform | /features                                |
| `/knowledge-hub`                       | Overview      | keep           | Admin Platform | /knowledge-hub                           |
| `/leads`                               | Workspace     | keep           | Workspace      | /leads                                   |
| `/leads/:leadId`                       | Workspace     | keep           | Workspace      | /leads/:leadId                           |
| `/logs`                                | Observability | keep           | Observability  | /logs                                    |
| `/work/messages`                       | Workspace     | keep           | Workspace      | /work/messages                           |
| `/work/messages/:messageId`            | Workspace     | keep           | Workspace      | /work/messages/:messageId                |
| `/metrics`                             | Observability | keep           | Observability  | /metrics                                 |
| `/notifications`                       | Workspace     | keep           | Workspace      | /notifications                           |
| `/observability`                       | Observability | keep           | Observability  | /observability                           |
| `/org-chart-test`                      | AI Team       | keep           | AI Team        | /org-chart-test                          |
| `/team/oracle`                         | AI Team       | keep           | AI Team        | /team/oracle                             |
| `/team/quality-analyst`                | AI Team       | keep           | AI Team        | /team/quality-analyst                    |
| `/team/apollo`                         | AI Team       | keep           | AI Team        | /team/apollo                             |
| `/portfolio`                           | Workspace     | keep           | Workspace      | /portfolio                               |
| `/product-owner`                       | Product Owner | redirect       | Product Owner  | /team/product-owner/overview             |
| `/product-owner/backlog`               | Product Owner | redirect       | Product Owner  | /stories/backlog                         |
| `/product-owner/coverage`              | Product Owner | redirect       | Product Owner  | /stories/backlog?view=readiness#coverage |
| `/product-owner/create`                | Product Owner | redirect       | Product Owner  | /stories/create                          |
| `/team/product-owner/epics`            | Product Owner | keep           | Product Owner  | /team/product-owner/epics                |
| `/product-owner/focus`                 | Product Owner | redirect       | Product Owner  | /stories/create#focus                    |
| `/team/product-owner/overview`         | Product Owner | keep           | Product Owner  | /team/product-owner/overview             |
| `/product-owner/readiness`             | Product Owner | redirect       | Product Owner  | /stories/backlog?view=readiness          |
| `/product-owner/roadmap`               | Product Owner | redirect       | Product Owner  | /team/product-owner/epics?tab=plan       |
| `/product-owner/traceability`          | Product Owner | redirect       | Product Owner  | /team/product-owner/epics?tab=dependency |
| `/qa`                                  | AI Team       | redirect       | AI Team        | /sophia-qa?section=qa                    |
| `/release-notes`                       | Observability | keep           | Observability  | /release-notes                           |
| `/work/schedules`                      | Observability | keep           | Observability  | /work/schedules                          |
| `/work/youtube-script`                 | Workspace     | keep           | Workspace      | /work/youtube-script                     |
| `/work/page-enhancement`               | Workspace     | keep           | Workspace      | /work/page-enhancement                   |
| `/work/blog-script`                    | Workspace     | keep           | Workspace      | /work/blog-script                        |
| `/work/marketing`                      | Workspace     | keep           | Workspace      | /work/marketing                          |
| `/screenshots`                         | AI Team       | keep           | AI Team        | /screenshots                             |
| `/team/seo-agent`                      | AI Team       | keep           | AI Team        | /team/seo-agent                          |
| `/sophia-qa`                           | AI Team       | keep           | AI Team        | /sophia-qa                               |
| `/services`                            | Observability | redirect       | Observability  | /infrastructure/architecture             |
| `/stories`                             | Stories       | redirect       | Product Owner  | /stories/backlog                         |
| `/stories/backlog`                     | Stories       | keep           | Product Owner  | /stories/backlog                         |
| `/stories/create`                      | Stories       | keep           | Product Owner  | /stories/create                          |
| `/work/stories/epics`                  | Stories       | keep           | Product Owner  | /work/stories/epics                      |
| `/stories/grooming`                    | Stories       | keep           | Product Owner  | /stories/grooming                        |
| `/stories/qa-review`                   | Stories       | keep           | Product Owner  | /stories/qa-review                       |
| `/stories/readiness`                   | Stories       | keep           | Product Owner  | /stories/readiness                       |
| `/stories/retro`                       | Stories       | keep           | Product Owner  | /stories/retro                           |
| `/work/stories/epics/:identifier`      | Stories       | keep           | Product Owner  | /work/stories/epics/:identifier          |
| `/work/stories`                        | Stories       | keep           | Product Owner  | /work/stories                            |
| `/work/stories/burndown`               | Stories       | keep           | Product Owner  | /work/stories/burndown                   |
| `/work/stories/improvements`           | Stories       | keep           | Product Owner  | /work/stories/improvements               |
| `/work/stories/improvements/:id`       | Stories       | keep           | Product Owner  | /work/stories/improvements/:id           |
| `/work/improvements`                   | Stories       | keep           | Product Owner  | /work/improvements                       |
| `/work/llm-config`                     | Work          | keep           | AI Team        | /work/llm-config                         |
| `/system`                              | Observability | keep           | Observability  | /system                                  |
| `/ux-designer`                         | AI Team       | keep           | AI Team        | /ux-designer                             |
| `/wiki`                                | Overview      | keep           | Admin Platform | /wiki                                    |
| `/workflow-steps`                      | AI Team       | redirect       | AI Team        | /agents?tab=youtube-script               |
| `/youtube-script`                      | AI Team       | redirect       | AI Team        | /agents?tab=youtube-script               |
| `/team/quality-analyst/gaps`           | Team          | keep           | Quality        | /team/quality-analyst/gaps               |
| `/work/epics`                          | Workspace     | keep           | Workspace      | /work/epics                              |
| `/work/epics/:epicId`                  | Workspace     | keep           | Workspace      | /work/epics/:epicId                      |
| `/work/epics/:epicId/stories/:storyId` | Workspace     | keep           | Workspace      | /work/epics/:epicId/stories/:storyId     |
