# TechNova Codex Goals

`TNV-CGL-001` · v1.0 · 26 August 2026

**Repository:** technova-platform (fork of sufyan-github/ruet-iot-club-75338f35)  
**Base branch:** `codex/complete-production-upgrade-20260823`  
**Scope source:** TNV-ORD-001 (17 modules, 100 requirements)

Designed version: https://claude.ai/code/artifact/81eb8574-20d2-4b63-9e96-04da9faaef56

## How to run these

One goal is one Codex task, one branch, one pull request. Do not merge two goals into a single run — the value of the ledger is that each item is reviewable against its own completion criteria.

Commit `AGENTS.md` to the repo root and this ledger plus TNV-ORD-001 to `docs/`. Then work in order. Phases build on each other; within a phase, goals are largely parallelisable.

**The one non-negotiable ordering: safeguarding ships before any student data is captured. G1.4 and G1.5 come before G2.1, always.**

For a well-defined goal, start implementation directly. For anything ambiguous — G1.4, G2.3, G5.3 — ask Codex to plan first and review the plan before it writes code.

### Two decisions needed before G0.5

A named backup and rollback owner, and confirmation that Cloudflare D1 placing data outside Bangladesh is acceptable for a government partnership. Both are inherited blockers from the club platform. Neither is something Codex can decide.

## Standing constraints

These live in `AGENTS.md`, which Codex loads automatically, so they need not be repeated in each task.

1. **Never trust the browser** — Approval state, identity numbers, payment amounts and status, completion state, certificate issuance, role grants and deletion are server-owned. A request body carrying any of them must be rejected with 422, not ignored.
2. **One permission per privileged route** — Every privileged route names an explicit permission resolved from the database on that request. Role-name checks in handler code are forbidden.
3. **Audit in the same batch** — A privileged mutation and its audit entry commit together in one D1 batch, or neither commits. The mutation also carries a human-readable reason and an idempotency key.
4. **Migrations are forward-only** — Never edit an applied migration. Add a new numbered file. Back up before applying remotely.
5. **Deletion is archival** — Set an archived or deleted timestamp. Hard-delete triggers exist for a reason; do not work around them.
6. **Strict schemas** — Domain schemas are `.strict()`. An unknown field is a rejection, not a silent drop — this is what stops privilege escalation through an extra JSON key.
7. **No new data gateway** — Do not widen `/data/query`, `/data/mutate` or `/data/rpc`. New capability means a new permission-gated route.
8. **Minors are the highest-sensitivity class** — A record flagged as a minor never appears in a public projection. Media identifying a minor is publishable only with a referenced consent. When in doubt, exclude.
9. **Frontend gating is presentation** — Hiding a button is not authorization. The server check must exist and must be tested.
10. **Test the denial, not just the success** — Every privileged route needs tests for denial, success, idempotent replay, conflict and immediate permission revocation.

## The ledger — 33 goals, 36 weeks

## P0 — Foundation (4 weeks, 7 goals)

Nothing new is built here. The fork becomes TechNova's, the three High-severity defects found in the club codebase are closed, and the gates that will hold every later phase are put in place. Ship this before anything else — every later goal assumes it.

### G0.1 — Fork, rename and strip club identity

**Goal**  
Turn the forked RUET IoT Club platform into the TechNova platform: package name, worker names, D1/R2 resource names, environment variables, branding, seeded content and every user-facing string.

**Context**  
The fork of ruet-iot-club-75338f35. @package.json @wrangler.jsonc @index.html @src/components/Navbar.tsx @src/components/Footer.tsx @public/ and the seeded rows in @migrations/. TechNova brand: deep navy #0A1424, cyan #22D3EE, amber #FBBF24, IoT node-network motif.

**Constraints**  
Do not touch auth, authorization, audit, idempotency or migration logic in this goal — only identity and configuration. Existing migrations are forward-only and must not be edited; add a new migration for seeded content changes. Keep the two fixed super-admin email addresses configurable rather than hard-coded, since the club's are baked into a trigger.

**Done when**
- `npm run build` and `npm run build:worker` pass.
- No occurrence of "RUET IoT Club", `ruetiotclub`, or club-specific colours remains in src/, public/, worker/ or wrangler.jsonc.
- A new forward-only migration reseeds settings and content for TechNova; no existing migration file is modified.
- The fixed super-admin allowlist is driven by configuration, and the last-super-admin invariant still passes its test.

### G0.2 — Retire the legacy data shim  
`D-01`

**Goal**  
Migrate every remaining caller of the Supabase-shaped compatibility shim onto the versioned Worker API, then delete the shim and its realtime subscriptions.

**Context**  
@src/integrations/cloudflare/client.ts is the shim. Known callers: @src/pages/Index.tsx (including a `postgres_changes` realtime subscription), @src/pages/Gallery.tsx, @src/pages/Team.tsx (members tab), @src/pages/Dashboard.tsx (profile and certificates), @src/pages/BlogWrite.tsx, and fallback paths in Research, Courses, CourseDetail, VerifyCertificate and Certificate. @src/lib/api.ts is the API client to use.

**Constraints**  
Every replacement call must go through `apiRequest()` with credentials, CSRF token and idempotency key where the existing endpoints require them. Where no endpoint exists yet, add one to the Worker with an explicit permission and an audit entry — do not widen `/data/query` or `/data/mutate`. The homepage realtime subscription is replaced by a polled or cached read, not by a new websocket.

**Done when**
- `src/integrations/cloudflare/` no longer exists and nothing imports it.
- `grep -r 'cloudflareData' src/` returns nothing.
- Every page that previously used the shim renders the same data from `/api/v1`.
- `npm run typecheck`, `npm run test:all` and `npm run build` pass.

### G0.3 — Close the submission-integrity defects  
`D-02, D-03, D-08`

**Goal**  
Add CSRF enforcement to the opportunity application endpoint, route member blog posts through the reviewed submission API, and consolidate the three inline CSRF implementations onto the shared middleware.

**Context**  
@worker/routes/community.ts holds `POST /opportunities/:id/apply`, the only user-facing submission that omits a CSRF token. @src/pages/BlogWrite.tsx writes an unpublished row directly through the shim instead of the review workflow every other contribution uses. Inline origin/CSRF logic is duplicated in @worker/routes/settings.ts, @worker/routes/submissions.ts and @worker/routes/content.ts; the shared implementation is `csrfMiddleware()` in @worker/middleware/.

**Constraints**  
The consolidation must be behaviour-preserving — the inline versions are equivalent today, so any test that passes before must pass after. Blog posts must enter the same twelve-state review workflow as other submissions, with a reference code and an author-visible status. Guest submission of an opportunity application must keep working; adding CSRF must not break the unauthenticated path.

**Done when**
- `POST /opportunities/:id/apply` rejects a request with a missing or invalid CSRF token, with a test proving it.
- A member blog post creates a `platform_submissions` row and appears in the admin review queue; no browser path writes a blog row directly.
- Exactly one CSRF/origin implementation exists in the Worker, used by all routes.
- `npm run test:worker` passes, including new tests for each of the three fixes.

### G0.4 — Introduce a route-level auth guard  
`D-04`

**Goal**  
Replace per-page self-gating with a declarative route guard so a protected route cannot be added without a guard.

**Context**  
@src/App.tsx declares every route flat with no guards; `/dashboard`, `/dashboard/membership`, `/blog/write`, `/join`, `/alumni/apply`, `/account/security` each gate themselves inside the component, and `/admin` gates inside @src/pages/AdminAccess.tsx.

**Constraints**  
The guard is client-side convenience only — server-side permission checks stay exactly as they are and must not be relaxed on the assumption that the guard is present. Preserve the existing redirect behaviour, including `?next=` on the admin route and the must-change-password interception.

**Done when**
- A single guard component wraps every authenticated route, declared in the router rather than inside pages.
- Removing a page's internal gate does not expose its data, because the guard covers it.
- Admin redirect and must-change-password behaviour is unchanged.
- `npm run test` passes with new tests for guarded and unguarded routes.

### G0.5 — Stand up TechNova environments  
`D-05`

**Goal**  
Create development, staging and production environments under TechNova's own Cloudflare account, domain, D1 and R2 resources, with no placeholder configuration remaining.

**Context**  
@wrangler.jsonc carries the club's environments, including a Turnstile test key `1x00000000000000000000AA` and `.invalid` sender addresses committed for staging. @README.md lists the deployment preconditions.

**Constraints**  
Secrets are installed with `wrangler secret put` and never committed or passed as command arguments. Production must not be deployed until the domain, resources, sending domain and a named backup owner are confirmed — write the checklist, leave production unapplied. Turnstile test keys must never appear outside development.

**Done when**
- `wrangler.jsonc` contains no `.invalid` host, no Turnstile test key outside development, and no placeholder sender address.
- Staging deploys and `GET /api/v1/health` and `/ready` return successfully against it.
- A deployment runbook names the backup owner slot, the secrets to install and the pre-migration backup step.
- `npm run check:phase5` passes locally.

### G0.6 — Reconcile the documentation and write AGENTS.md  
`D-07`

**Goal**  
Bring the docs level with the code, renumber the architecture decision records, and write the AGENTS.md that every later Codex run will read.

**Context**  
@docs/implementation-plan.md documents through phase 5 while @migrations/ reaches 0027 and the event lifecycle has shipped. @docs/adr/ holds 0001–0005; ADR-007 sits outside that directory as @docs/adr-007-connected-event-lifecycle.md; ADR-0006 does not exist. The TechNova requirements document TNV-ORD-001 is the new source of scope.

**Constraints**  
Do not rewrite accepted ADRs — their decisions stand; renumber and relocate only, and add a new ADR for any TechNova decision that departs from them. AGENTS.md must be short and accurate rather than long and vague: layout, commands, conventions, do-not rules, verification.

**Done when**
- All ADRs live in `docs/adr/` with consecutive numbers and one naming convention; the gap is either filled or explicitly recorded as retired.
- `docs/implementation-plan.md` reflects what has actually shipped and points at TNV-ORD-001 for future scope.
- `AGENTS.md` exists at the repo root and states the layout, build/test/lint commands, engineering conventions, do-not rules and verification steps.
- A new ADR records the fork decision and the shared-core extraction plan (OD-03).

### G0.7 — Install the quality harness  
`NFR-01 – NFR-04`

**Goal**  
Add automated accessibility and performance checks to continuous integration, reporting but not yet failing, so the baseline is measured before the targets are enforced in P6.

**Context**  
@.github/workflows/ci.yml runs types, lint, tests, migrations and build. The requirements set FCP under 1.8s and LCP under 2.5s on simulated 3G, initial JS under 200KB compressed for public routes, and WCAG 2.1 AA.

**Constraints**  
Report-only in this phase — a failing budget must not block a merge until G6.4 flips it. Measure the public routes that matter: home, programme, institution directory. Keep the added CI time under two minutes.

**Done when**
- CI produces an accessibility report and a performance report for at least three public routes on every pull request.
- The current baseline numbers are committed to the repository so later regressions are visible.
- The checks do not fail the build.
- Total CI wall-clock increase is under two minutes.

## P1 — Institutions and safeguarding (6 weeks, 5 goals)

The largest gap between the inherited codebase and TechNova's work. The club platform models individual people; TechNova's unit of work is an institution, and its participants include children. Nothing involving students may ship before consent does.

### G1.1 — Bilingual foundation  
`NFR-05, FR-01.2`

**Goal**  
Add Bangla and English across the interface and the content model, with a persistent language switch and a `lang` attribute that follows the selection.

**Context**  
The inherited platform has no internationalisation at all: @index.html is hard-coded `lang="en"` and no localisation library is present. Content lives as JSON envelopes in `website_content_items` with typed detail tables. Bangla is the default for school- and student-facing routes; English for partner-, donor- and research-facing routes.

**Constraints**  
Content translation is a per-field concern, not a duplicate record — a programme has a Bangla title and an English title, not two programmes. Bengali numerals where the surrounding text is Bangla. All dates in Asia/Dhaka. Do not introduce a heavyweight i18n runtime that costs the public bundle budget set in NFR-02.

**Done when**
- Every public route renders fully in both languages with a persistent switch, and `<html lang>` follows it.
- A forward-only migration adds language-scoped fields to the content model without breaking existing rows.
- Route-level language defaults behave as specified.
- Added JavaScript for localisation is under 15KB compressed.

### G1.2 — Institution registry — schema and API  
`M03 · FR-03.1 – FR-03.6`

**Goal**  
Build the institution as a first-class entity: record, lifecycle, agreements and geographic rollup, with a Worker API behind explicit permissions.

**Context**  
Nothing equivalent exists in the 27 inherited migrations. Follow the patterns already established there: STRICT tables, TEXT ids, ISO-8601 timestamps, CHECK-constraint enums, BEFORE UPDATE transition triggers, BEFORE DELETE abort triggers, and permission-gated idempotent commands that write their audit entry in the same D1 batch.

**Constraints**  
Lifecycle PROSPECT → CONTACTED → MOU_PENDING → ACTIVE → DORMANT → EXITED, with transitions enforced by a trigger, not by application code alone. Every transition carries an actor, a timestamp and a reason. Deletion is archival. New permissions `institution.read`, `institution.manage`, `institution.approve` are seeded in a forward-only migration.

**Done when**
- Migration creates institution, agreement and geographic tables with transition and delete-protection triggers.
- API supports create, read, list, transition and agreement management, each permission-gated, idempotent and audited.
- An illegal lifecycle transition is rejected at the database boundary, with a test proving it.
- `npm run test:worker` passes with tests for denial, success, replay, conflict and immediate permission revocation.

### G1.3 — Institution registry — admin and public UI  
`M03 · FR-03.3, FR-03.6`

**Goal**  
Build the admin section for onboarding and managing institutions, and the public directory that exposes only allowlisted fields.

**Context**  
@src/components/admin/AdminShell.tsx provides the permission-aware navigation, and @src/components/admin/AdminUI.tsx the shared primitives. @docs/ADMIN_DESIGN_SYSTEM.md defines the admin conventions. The public directory follows the existing `/community/:kind` pattern.

**Constraints**  
Three onboarding paths converge on one record: public expression of interest, staff-entered field visit, and bulk import. The public directory must never expose a teacher's personal contact or any student data. Follow the admin design system rather than the public site's cyber styling.

**Done when**
- An institution can be onboarded from all three paths and reaches the same record.
- Admin list, detail, lifecycle transition and agreement views work behind their permissions.
- The public directory returns only name, type, district, programmes running and year joined.
- Geographic rollup to upazila, district and division returns correct counts.

### G1.4 — Safeguarding — minors, guardians and consent  
`M06 · FR-06.1 – FR-06.4, FR-06.7`

**Goal**  
Introduce the concept of a minor, a guardian and a scoped consent record, and make consent a precondition for participation.

**Context**  
Nothing in the inherited platform represents any of this. Consent scopes: participation, photography, publication, data retention. Capture is either a digital signature or a scanned paper form. Media records live in `website_media_objects`.

**Constraints**  
This is the highest-sensitivity data class in the system. A participant flagged as a minor must never appear in any public projection, under any code path. Publication of media identifying a minor requires a valid publication consent referenced from the media record. Consent withdrawal must propagate — suppressing public output and removing published images within the stated SLA. Access to consent records is itself permission-gated and logged.

**Done when**
- A participant record with an under-18 indicator is flagged and excluded from every public projection, proven by a test per public endpoint.
- A guardian consent record captures scope, method, date and verified contact, and can be withdrawn.
- Withdrawal propagates: images are unpublished and public output suppressed, with a test covering the path.
- A stated retention period exists for minor data, after which it reduces to aggregate counts.

### G1.5 — Safeguarding — clearance and incidents  
`M06 · FR-06.5, FR-06.6`

**Goal**  
Record safeguarding briefings and code-of-conduct acceptance for anyone who will be present with students, and provide a restricted incident channel.

**Context**  
Builds on G1.4. The trainer entity arrives in G2.5; design the clearance record so it attaches to any person, not only a trainer.

**Constraints**  
Incident cases are visible only to a named safeguarding lead and super administrators — not to general administrators, and not in the ordinary admin overview counts. The case log is immutable in the same way audit logs are. The new permissions `safeguarding.read`, `safeguarding.manage`, `consent.read`, `consent.manage`, `incident.manage` are seeded in a forward-only migration and `incident.manage` is separated from `safeguarding.manage`.

**Done when**
- A person cannot be assigned to any student-facing activity without current clearance, enforced server-side.
- An incident can be reported, is visible only to the safeguarding lead and super admins, and its log cannot be edited or deleted.
- A general administrator with broad permissions cannot read an incident, proven by a test.
- Incident counts do not leak through the admin overview metrics.

## P2 — Delivery (6 weeks, 5 goals)

How a programme actually reaches students: the cohort, the trainer, the attendance record and the hardware in the room. This is the phase that removes the most manual work.

### G2.1 — Programmes and cohorts — schema and API  
`M04 · FR-04.1 – FR-04.3, FR-04.5, FR-04.7`

**Goal**  
Model a programme as a curriculum and a cohort as one delivery of it at one institution, with server-computed completion.

**Context**  
Depends on G1.2 for institutions and G1.4 for consent. The inherited course model in `learning_courses` is a different thing — a self-paced online course — and must not be conflated with a cohort. Reuse its server-recomputed-completion pattern, not its tables.

**Constraints**  
Completion is computed by the server from attendance and assessment thresholds defined on the programme; no client value is trusted. Enrolling a participant under 18 without a valid consent reference must fail at the database boundary, not only in the API. A trainer cannot be assigned to two cohorts whose sessions overlap.

**Done when**
- Programme and cohort tables exist with lifecycle triggers and delete protection.
- Enrolling a minor without a consent reference is rejected by a constraint, with a test.
- Cohort completion recomputes server-side and cannot be set by a client payload.
- Overlapping trainer assignment is rejected, with a test.

### G2.2 — Cohort operations UI  
`M04 · FR-04.6`

**Goal**  
Build the admin and trainer interfaces for planning a cohort, enrolling participants, running sessions and closing with a report.

**Context**  
Follows the admin design system. The closing report covers attendance rate, completion rate, devices built, teacher feedback and photographs cleared for use — the last of which depends on G1.4 consent.

**Constraints**  
The trainer view is a different surface from the admin view and must work on a phone held in one hand at the back of a classroom. Photographs may only be attached to a closing report if their consent state allows it.

**Done when**
- A cohort can be planned, staffed, enrolled, delivered and closed entirely in the interface.
- The trainer view is usable at 390px wide with 44px touch targets.
- The closing report generates and can be exported.
- Media without publication consent cannot be attached to a report, enforced server-side.

### G2.3 — Offline-tolerant attendance  
`M04 · FR-04.4 · NFR-07`

**Goal**  
Let a trainer record per-session attendance on a phone with no connectivity, and reconcile safely when the connection returns.

**Context**  
Rural school connectivity cannot be assumed — this is a stated non-functional requirement, not a nice-to-have. The Worker's idempotency contract (`Idempotency-Key`, `command_idempotency`) already exists and is the right mechanism for safe replay.

**Constraints**  
Local state is a queue of intended changes, never a second source of truth. Each queued record carries its own idempotency key so a reconnection replay cannot double-count. A conflicting server-side amendment wins and is surfaced to the trainer rather than silently overwritten. Amendment after the session is a separate permission, `attendance.amend`.

**Done when**
- Attendance can be recorded fully offline and survives an app reload.
- Reconnection replays without creating duplicates, proven by a test that replays the same queue twice.
- A server-side amendment made while offline is surfaced as a conflict, not overwritten.
- `attendance.amend` is a distinct permission from `attendance.record`.

### G2.4 — Learning Pods and inventory  
`M05 · FR-05.1 – FR-05.6`

**Goal**  
Track every component, kit and pod from procurement to the classroom it sits in, with an immutable movement ledger.

**Context**  
Nothing equivalent exists in the inherited codebase. The immutable-history pattern is already used well in `submission_events`, `event_registration_events` and `finance_transaction_events` — follow it. Depends on G1.2 for institutions.

**Constraints**  
Every movement — received, issued to pod, returned, damaged, written off, transferred — is an append-only ledger entry naming the actor and the reason. Write-off is a separate permission, `inventory.writeoff`. Partner-supplied stock carries its partner reference so it can be reported back. A reorder threshold raises a task rather than sending an email nobody reads.

**Done when**
- Item catalogue, pod, and movement ledger tables exist, with the ledger append-only at the database boundary.
- Stock is queryable per warehouse and per pod, and a physical verification produces a variance list against the manifest.
- `inventory.writeoff` is separated from `inventory.manage` and required for write-offs.
- Partner-funded stock is attributable to its partner in a query.

### G2.5 — Trainer roster and deployment  
`M09 · FR-09.3 – FR-09.5`

**Goal**  
Add the trainer as a tracked population alongside the inherited member and volunteer domains, with certification and safeguarding gating.

**Context**  
The membership and volunteer domains in @worker/routes/membership.ts and @worker/routes/workflow.ts are the pattern to follow — separate identity namespaces, per-batch counters, frozen submitted content, insert-once decisions. Depends on G1.5 for clearance and G2.1 for cohorts.

**Constraints**  
A trainer record must not become a third copy of the person; it attaches to the existing account. Assignment to a cohort is blocked unless both safeguarding clearance and programme certification are current — enforced server-side, not by hiding a button. Volunteer hours are recordable against cohorts and events.

**Done when**
- A trainer record holds competencies, certified programmes, districts, clearance status and deployment history.
- Assignment without current clearance or certification is rejected by the API, with a test.
- Volunteer hours are reportable per volunteer and per programme.
- Membership and volunteer identity namespaces remain separate and untouched.

## P3 — Credentials and public site (5 weeks, 4 goals)

What a student walks away with, and what the world sees. Both depend on P1 and P2 having produced real records to draw from.

### G3.1 — Certificate domains and bilingual artefacts  
`M11 · FR-11.1 – FR-11.5`

**Goal**  
Extend the inherited certificate system to cohort and competition domains, and render bilingual certificates carrying a verification QR code.

**Context**  
@worker/routes/certificates.ts already implements request → eligibility re-check → sequential allocation from `certificate_sequences` → issuance in one batch → public verification projection → revocation, with `domain_type` already supporting COURSE and EVENT. This is an extension, not a rewrite.

**Constraints**  
Issuance stays server-owned: no browser path may create a certificate or allocate a number, and the eligibility re-check at approval time must be preserved. The number format and sequence mechanism carry over. The QR resolves to the existing public verification URL.

**Done when**
- `domain_type` supports COHORT and COMPETITION, with eligibility rules for each.
- Certificates render in Bangla and English and carry a working verification QR.
- A teacher-training certificate is a distinct type and countable per institution.
- No new browser path can issue a certificate, proven by a test.

### G3.2 — Course adaptations  
`M07 · FR-07.2 – FR-07.4`

**Goal**  
Make the inherited learning platform work for a Bangla-speaking audience on district mobile data, and add the teacher-training track.

**Context**  
The course → module → lesson → content structure in @worker/routes/platform.ts transfers unchanged. Depends on G1.1 for the bilingual layer.

**Constraints**  
Bangla content is first-class, not a translation layer bolted on. A lesson must be completable on a 3G connection in a district town — downloadable PDFs, and video encoded and served accordingly. Paid enrolment must still require server-verified payment before any progress is accepted.

**Done when**
- Courses carry Bangla content and metadata as first-class fields.
- A lesson completes over a simulated 3G connection within a stated time budget, measured in CI.
- The teacher-training track has its own completion criteria and certificate type.
- Payment gating on progress is unchanged, proven by the existing tests.

### G3.3 — Public site rebuild  
`M01 · FR-01.1, FR-01.3, FR-01.4, FR-01.7`

**Goal**  
Rebuild the public information architecture around the two-wing positioning, with programmes and the institution directory as first-class sections.

**Context**  
The club's IA — home, about, projects, events, research, courses, alumni, people, gallery, blog, contact, partners, opportunities — is the starting point but not the answer. TechNova adds programmes, institutions, products and reports. @src/components/Navbar.tsx and @src/components/Footer.tsx currently hard-code their links, and the footer hard-codes contact details the contact page reads from settings (D-10).

**Constraints**  
No page may frame TechNova as a school-lab programme alone. Every public entity is addressed by a stable slug; any retired route gets an explicit redirect. Metadata is generated per route from the environment-configured site URL, never hard-coded as it is today. Footer contact details read from settings.

**Done when**
- Navigation and footer are generated from one source and read contact details from settings.
- Programmes, institutions, products and reports have public sections.
- Every public entity has a stable slug and retired club routes redirect rather than 404.
- Per-route metadata, canonical, OG and JSON-LD are generated from the configured site URL.

### G3.4 — Public impact page and report archive  
`M01 · FR-01.5, FR-01.6`

**Goal**  
Publish live impact figures and a downloadable report archive — the two things a partner or ministry looks for first.

**Context**  
The indicator engine arrives in G5.3; this goal builds the presentation and a read API that the engine will later populate, backed initially by computed counts from existing records.

**Constraints**  
Every published figure states its reporting period and the date it was computed. No figure may be hand-entered. If an indicator has no data yet, the page says so rather than showing a zero that reads as a claim.

**Done when**
- The impact page renders institutions reached, students trained, labs commissioned and devices built, each with period and computation date.
- Figures are computed from primary records, with no hand-entry path.
- Reports are downloadable as PDF from a public archive.
- An indicator with no data renders as unavailable, not as zero.

## P4 — Innovation wing (6 weeks, 4 goals)

The half of TechNova that is meant to earn. None of this exists in the inherited codebase, which has no commercial dimension at all.

### G4.1 — R&D project extensions  
`M12 · FR-12.1 – FR-12.5`

**Goal**  
Extend the inherited project and research records with what an engineering programme actually needs: readiness level, bill of materials, prototype versions, field tests and intellectual-property status.

**Context**  
@worker/routes/projects.ts and the `research_works` tables carry over with their review workflow and document handling intact.

**Constraints**  
This is an extension of existing tables and routes, not a parallel subsystem — the same mistake ADR-007 warns against for events. The bill of materials links to the item catalogue from G2.4 so a prototype's cost is real rather than estimated twice.

**Done when**
- Projects carry TRL, bill of materials linked to the item catalogue, unit cost, funding source and intended output.
- Prototype versions and field-test logs are recorded with site, date, result and defects.
- IP status records ownership, licence, partner claim and publication embargo.
- The existing project and research review workflow is unchanged.

### G4.2 — Product catalogue and quotations  
`M13 · FR-13.1, FR-13.4, FR-13.6`

**Goal**  
Build the catalogue that turns an R&D output into something sellable, and the quotation that turns interest into an order.

**Context**  
Depends on G2.4 for stock and G4.1 for the bill of materials. Money in this codebase is always integer minor units with an explicit currency — follow that.

**Constraints**  
Institutional and individual prices are separate fields, not a discount calculated at checkout. A quotation converts to an order without re-keying. Margin must be reportable per SKU and per period, because the sustainability argument in the partnership proposal rests on it.

**Done when**
- Products carry SKU, BOM link, unit cost, list price, institutional price, stock position and lifecycle status.
- A quotation can be issued to an institution or partner and converted to an order.
- Margin per SKU and per period is reportable.
- All money is stored as integer minor units with an explicit currency.

### G4.3 — Orders, payment and fulfilment  
`M13 · FR-13.2, FR-13.3, FR-13.5`

**Goal**  
Take an order from placement to delivery, reusing the inherited payment-evidence pattern and decrementing stock on dispatch.

**Context**  
The payment pattern to reuse is in @worker/routes/workflow.ts: the expected amount is snapshotted server-side into an immutable request, the payer submits only method and reference, and a separate role verifies through an insert-once decision. `finance_transactions` mirrors payments automatically by trigger.

**Constraints**  
The buyer must never be able to influence the expected amount, the currency or the payment status — the same invariant the membership flow already enforces. Dispatch and the inventory decrement happen in one transaction, so stock cannot drift from reality. Order lifecycle PLACED → CONFIRMED → PAID → DISPATCHED → DELIVERED → CLOSED with CANCELLED and RETURNED branches, enforced by trigger.

**Done when**
- An order moves through its lifecycle with transitions enforced at the database boundary.
- A buyer-supplied amount, currency or status is rejected with 422, proven by a test.
- Dispatch decrements inventory in the same transaction as the dispatch record.
- The order payment appears in `finance_transactions` through the existing trigger, not a new code path.

### G4.4 — Budgets, expenses and revenue lines  
`M16 · FR-16.2 – FR-16.6`

**Goal**  
Add the budget side to the inherited ledger: budgets per period and programme, expense claims with approval thresholds, revenue attribution and restricted-fund tracking.

**Context**  
@worker/routes/community.ts holds the finance endpoints and `finance_transactions` is already immutable with append-only history. Depends on G4.3 for order revenue.

**Constraints**  
Expenses post to the ledger only on approval, and the approval threshold is configuration, not code. Payroll is a recurring committed cost recorded without storing any bank account number. Restricted funds are distinguishable from unrestricted and their spend is reportable against the grant that restricted them.

**Done when**
- Budgets are definable per period and per programme or grant, with variance reporting against actuals.
- An expense claim carries a receipt, routes for approval against a threshold, and posts only on approval.
- Revenue is attributable to a line: product sales, course fees, event fees, grants, sponsorship, membership.
- Restricted spend is reportable against its grant, and no bank account number is stored anywhere.

## P5 — Partners and evidence (5 weeks, 4 goals)

Turning work already recorded into the evidence that renews a partnership. Every figure must be traceable to the record that produced it.

### G5.1 — Partnerships, contributions and deliverables  
`M14 · FR-14.1 – FR-14.3, FR-14.6`

**Goal**  
Make a partnership an obligation with money, deliverables and deadlines attached, rather than a directory entry.

**Context**  
The inherited `partner_profiles` table already supports promotion from a collaboration submission via `source_submission_id` — keep that path. What is missing is everything after the handshake.

**Constraints**  
Committed contributions are itemised by kind — cash, components, mentorship hours, venue, equipment — each with a value, a delivery schedule and a received-to-date position. Component contributions link to the inventory ledger from G2.4 so what a partner gave can be traced to the pod it went into. An approaching or missed deliverable raises a task.

**Done when**
- Partnerships hold agreement, term, contacts, renewal date and itemised contributions with received-to-date positions.
- Component contributions reconcile against inventory receipts.
- Deliverables carry due dates and evidence, and raise a task when approaching or missed.
- A collaboration submission converts to a partnership without re-entry.

### G5.2 — Partner portal  
`M14 · FR-14.4`

**Goal**  
Give an authenticated partner representative a scoped view of their own partnership and nothing else.

**Context**  
Depends on G5.1. The permission model already supports scoped read — `people_profiles` and `partner_profiles` filter public projections — but a self-service external role is new.

**Constraints**  
This is the highest-risk read surface in the system: one scoping bug shows partner A the terms of partner B. Scoping must be enforced in the query, not by filtering after the fact, and must be covered by a test that asserts a cross-partner read returns nothing.

**Done when**
- A partner representative sees contributions received, activities delivered, attributable impact and their report archive.
- A cross-partner read returns no data, proven by a test asserting it at the API level.
- Scoping is applied in the query, not post-filtered.
- No student or minor data is reachable through the portal under any parameter.

### G5.3 — Indicator engine  
`M15 · FR-15.1 – FR-15.3, FR-15.6`

**Goal**  
Compute every published figure from primary records, disaggregable and traceable back to the rows behind it.

**Context**  
Depends on P1 through P4 having produced those records. The minimum indicator set is in FR-15.1: institutions engaged, labs commissioned, students trained, teachers trained, female participation rate, devices built, competitions held, districts covered, volunteer hours, revenue by line.

**Constraints**  
No hand-entry path may exist for any indicator. Every value must be reproducible from primary records at a later date — which means the computation is versioned and the period is stored, not inferred. Disaggregation by gender, class level, institution type, district and programme must not require a new query per combination.

**Done when**
- Each indicator has a stored definition, unit, source, frequency, baseline and target.
- Values are computed from primary records with no hand-entry path anywhere in the API.
- Disaggregation by all five dimensions works from one query surface.
- Recomputing a past period reproduces the published figure exactly, proven by a test.

### G5.4 — Report packs  
`M14 · FR-14.5 · M15 · FR-15.4`

**Goal**  
Generate the period and grant report packs an organisation is judged on — bilingual PDF, narrative, figures, financial summary and evidence annexes.

**Context**  
Depends on G5.3. PDF generation must be asynchronous — the inherited architecture explicitly requires long work to be queued rather than run inline in a request.

**Constraints**  
Figures in a report come from the indicator engine, never from a separate query written for the report — otherwise the two will disagree in front of a donor. Reports are versioned and immutable once published, because a partner will hold a copy.

**Done when**
- A period report generates as a bilingual PDF containing narrative, figures, financial summary and annexes.
- A grant report can be produced per partner per period.
- Generation is asynchronous and does not block a request.
- A published report is immutable and versioned, and its figures match the indicator engine exactly.

## P6 — Scale (4 weeks, 4 goals)

National reach, and the gates that keep quality from decaying as the surface grows.

### G6.1 — Multi-round competitions  
`M08 · FR-08.1, FR-08.2, FR-08.5`

**Goal**  
Extend the inherited event model to a multi-round national competition with teams as well as individual entrants.

**Context**  
@worker/domain/events.ts and the `managed_events` table are unusually complete — location modes, a capacity guard trigger, registration/payment/attendance state machines and per-event certificate policy flags. ADR-007 is explicit that events must not be forked into a parallel subsystem.

**Constraints**  
Extend, do not fork. Rounds are school → district → divisional → national with progression rules; a team is an entity, not a comma-separated field. Events record their host institution and district so activity feeds the coverage reporting in G6.3. The `/events/register` route must stop depending on router state for identity (FR-08.6).

**Done when**
- A competition runs across four rounds with progression rules, from one event model.
- Teams and individual entrants are both supported.
- Events carry host institution and district.
- `/events/register` no longer depends on router state, and the existing event tests still pass.

### G6.2 — Judging and results  
`M08 · FR-08.3, FR-08.4`

**Goal**  
Add named judges, weighted rubrics, per-judge scoring and a computed aggregate no single judge can overwrite.

**Context**  
Depends on G6.1. The insert-once decision pattern from @worker/routes/workflow.ts is the right model for a judge's score: written once, immutable, and aggregated by the server.

**Constraints**  
The aggregate is computed by the server from the individual scores and is not writable. A judge cannot see another judge's score before submitting their own. Results are publishable per round with an audit trail, and a scoring dispute is recordable and resolvable without editing the original scores.

**Done when**
- Judges, rubrics with weighted criteria, and per-judge scores exist, with scores immutable once submitted.
- The aggregate is server-computed and has no write path.
- A judge cannot read another judge's score before submitting, proven by a test.
- A dispute is recordable and resolvable without mutating the original scores.

### G6.3 — Geographic rollup and coverage  
`M03 · FR-03.5 · M15`

**Goal**  
Report national coverage — institutions, cohorts, students, events and labs by upazila, district and division — without manual counting.

**Context**  
Depends on G1.2 and G5.3. Bangladesh has 8 divisions, 64 districts and roughly 495 upazilas; the reference data must be seeded rather than typed by hand at each site.

**Constraints**  
Administrative geography is seeded reference data with stable codes, so a district renaming does not orphan history. Coverage figures come from the indicator engine, not a separate query.

**Done when**
- Administrative geography is seeded with stable codes and used consistently.
- Coverage rolls up correctly at all three levels, verified against a known fixture.
- Coverage figures come from the indicator engine.
- A public coverage view exists that exposes no institution-level personal data.

### G6.4 — Enforce the quality gates  
`NFR-01 – NFR-04 · G0.7`

**Goal**  
Flip the accessibility and performance checks installed in G0.7 from reporting to blocking, and fix whatever they surface.

**Context**  
The baseline committed in G0.7 is the starting point. Targets: FCP under 1.8s and LCP under 2.5s on simulated 3G on a mid-range Android device for the home, programme and institution-directory routes; initial JavaScript under 200KB compressed for public routes; WCAG 2.1 AA.

**Constraints**  
Do not meet the budget by removing features — meet it by lazy-loading, splitting and trimming. Admin and dashboard code must not be in the public bundle. A manual keyboard and screen-reader pass is part of this goal, not a follow-up.

**Done when**
- CI fails a pull request that breaches the performance budget or introduces a WCAG 2.1 AA violation.
- All three measured public routes meet their targets on simulated 3G.
- Public initial JavaScript is under 200KB compressed, with admin code excluded from it.
- A documented manual keyboard and screen-reader pass is recorded for the main public flows.