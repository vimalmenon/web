# COM-1124: Stories workspace path

**Decision date:** 2026-12-17. **Consultation:** Product Owner consulted on the final route map on 2026-12-17. **Sign-off:** Oracle signed off on the final route map on 2026-12-17, as recorded in the COM-1124 handoff.

Stories is a top-level admin workspace for day-to-day work. The Product Owner section remains a plan and role workspace, not the home for story operations.

| Route                         | Destination                                                                                 |
| ----------------------------- | ------------------------------------------------------------------------------------------- |
| `/stories`                    | Redirect to `/stories/backlog`                                                              |
| `/stories/backlog`            | Backlog list, board, By main story, filters, intake, expanded details, specs and QA actions |
| `/stories/create`             | Create Story                                                                                |
| `/stories/qa-review`          | In Review queue for Quality Analyst sign-off; review actions remain in Backlog              |
| `/stories/epics`              | Main stories, progress and sub-stories; manage groups in Backlog                            |
| `/stories/readiness`          | Readiness                                                                                   |
| `/stories/:identifier`        | Story metadata and shared specs editor                                                      |
| `/product-owner`              | Redirect to `/product-owner/overview`                                                       |
| `/product-owner/overview`     | Product Owner overview                                                                      |
| `/product-owner/coverage`     | Coverage gaps                                                                               |
| `/product-owner/focus`        | Product Owner focus                                                                         |
| `/product-owner/roadmap`      | Roadmap                                                                                     |
| `/product-owner/traceability` | Traceability                                                                                |
| `/product-owner/backlog`      | Redirect to `/stories/backlog`                                                              |
| `/product-owner/create`       | Redirect to `/stories/create`                                                               |
| `/product-owner/readiness`    | Redirect to `/stories/readiness`                                                            |

The audit gaps were a directly linkable story detail/edit page with shared acceptance criteria and blocked-by editors (plus test notes, evidence and Copilot prompt), a dedicated QA In Review queue, and an epics/main-story management view. The existing backlog list, board, By main story, intake, Create Story and Readiness workflows are retained. The AI Team's Product Owner tool opens Overview; its Quality Analyst tool opens the QA Review queue. This is a frontend-only decision using existing APIs.

## Product Decisions wiki entry (copy-ready)

**COM-1124 — Move day-to-day story work into Stories (2026-12-17).** After Product Owner consultation and Oracle sign-off, the admin Stories section opens at `/stories/backlog`. Its tabs are Backlog, Create Story, QA Review, Epics and Readiness. Use `/stories/:identifier` to view metadata and edit acceptance criteria, blockers and other specs. Overview, Coverage, Focus, Roadmap and Traceability remain under `/product-owner`. Legacy Product Owner backlog, create and readiness URLs redirect to their Stories counterparts.

## Oracle knowledge entry (copy-ready)

**COM-1124 route ownership, effective 2026-12-17:** Use `/stories/backlog`, `/stories/create`, `/stories/qa-review`, `/stories/epics`, `/stories/readiness` and `/stories/:identifier` for story operations. `/stories` redirects to Backlog. QA Review lists only In Review stories; verdicts are recorded in Backlog. Epics lists main stories with sub-story progress and links to Backlog for management. Product Owner plan surfaces stay at `/product-owner/{overview,coverage,focus,roadmap,traceability}`. The old `/product-owner/{backlog,create,readiness}` URLs are redirects, not live routes. No backend changes.

Live wiki and Oracle publishing were not available from this repository run; the entries above are ready to copy.
