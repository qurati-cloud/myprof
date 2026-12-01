# Academy implementation roadmap
Updated 2026-12-01
## Constraints
Arabic first; independent adult and child curricula for ar,en,fr,es,ms,tr. No new paid services without owner approval. Human Arabic audio; reviewed synthetic audio elsewhere. Only approved content published.
## Delivery priorities
1. Audit existing academy and deployment; verify tests and browser behavior.
2. Secure server-side identity, email verification, recovery, owner/admin/editor/teacher/student/parent roles, scoped editor permissions and audit trail. Admin invitations and free grants independent of roles.
3. Arabic initial approved learning unit, three-day trial without card, actual baseline and progress report; preserve progress after expiry.
4. Server-side entitlements and verified payment events; research Stripe, PayPal, Whish Money and store billing eligibility before integration. No automatic charge without explicit consent.
5. Complete Arabic adult nine levels and child fifteen levels, source index, human review and audio manifests.
6. Meet authenticated rooms, real cross-network calls, collaborative board and library.
7. Organic marketing: localized landing pages, SEO, consent-based email, educational posts, referral tracking, school outreach, conversion and retention metrics. No fake testimonials or spam. Publish only with authorized accounts.
8. Android/iOS builds and store compliance; web/PWA first if fees unavailable.
9. Independent English, French, Spanish, Malay and Turkish curricula.
## Current verified changes
curriculum.json contains six target program definitions and planned commercial policy. This is configuration only; authentication, billing, marketing publication and production entitlement enforcement are not verified.
## Completion criteria
Implementation, tests, security checks, deployment verification, human approval for scientific content. Keep private student data and secrets outside public repository.

## Account service progress
- access-policy.mjs and regression tests added; tests not yet executed.
- account-service.mjs defines transactional one-time trial and scoped free grant/revoke operations with audit events. Requires authenticated server adapter and transactional persistent store; not deployed or wired to UI.
