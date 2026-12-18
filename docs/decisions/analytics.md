# ADR: Analytics for the admin dashboard

## Status

**Status:** Accepted
**Date:** 2026-12-19
**Decision:** Deliberately none.

## Context

The admin dashboard at `admin.completeautomate.com` is an internal Vite and
React single-page app built from `web/apps/admin`. Access requires Cognito
sign-in and membership in the `Admin` group.

The dashboard is not the public marketing site (`completeautomate.github.io`).
Analytics on the dashboard would track only the owner's own internal usage.

## Decision

**Deliberately none.** Do not add any third-party analytics script to the admin
dashboard. This excludes Google Analytics (`gtag`), Plausible, Umami, Fathom,
GoatCounter, Matomo, and all other third-party analytics. This ADR records the
absence of analytics as an explicit, auditable decision.

## Rationale

- The dashboard is a private, sign-in-gated internal tool with no audience to
  measure.
- Third-party scripts introduce cookie, privacy, and compliance concerns that
  the homelab deliberately avoids. The homelab favors self-hosting,
  Authelia/Cognito access controls, and a no-cookie ethos.
- A third-party script in the shared head adds attack surface and supply-chain
  risk to a privileged admin interface.
- First-party observability already covers operational needs without a
  client-side tracker: Hestia's `/api/v1/services/status`, Loki logs, Prometheus
  metrics, and self-health checks.

## Consequences and injection point

No analytics tag or occurrence test is needed. The companion story COM-1207 is
not applicable.

If a future decision adds analytics, it must meet all of these constraints:

- Add the tag exactly once in the shared head template
  `web/apps/admin/index.html` as a `<script defer ...>` tag.
- Keep analytics cookie-free and respect Do Not Track (DNT).
- Do not block rendering or cause layout shifts.
- Add a test that asserts exactly one occurrence of the analytics tag in the
  served HTML.

These constraints are recorded for completeness and are not activated because
the decision is to add no analytics.

## Considered alternatives

Plausible and Umami were considered as privacy-respecting options and rejected
because there is no audience to measure and first-party observability already
covers operational needs.
