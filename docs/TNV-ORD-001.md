# TechNova Organisation Requirements

`TNV-ORD-001` · v1.0 · 26 August 2026 · Draft for owner review

Designed version: https://claude.ai/code/artifact/c88bc3be-e8c3-42a5-ada7-29a291a08d30

## 1. Purpose and scope

What TechNova must be able to do as an organisation, and what its platform must do to make that possible.

Written from three sources read in full: the TechNova Strategic Partnership Proposal in this project; the public information architecture of ruetiotclub.org; and the RUET IoT Club platform source (`ruet-iot-club-75338f35`, branch `codex/complete-production-upgrade-20260823`) — 27 migrations, ~17,000 lines of Cloudflare Worker code, 6 ADRs, the implementation plan and both design-system documents.

Roughly 60% of what TechNova needs already exists in that codebase and works. This document is explicit about which 60%.

**Out of scope:** visual design beyond inherited tokens; curriculum content; legal drafting; TechNova's legal constitution (see OD-01).

## 2. Positioning and operating model

Two wings of equal weight, one spine. School labs sit inside wing one — a part of the work, not the identity.

**Wing 01 — Learning and skills:** school programme (class 6+), campus chapters, teacher training, professional track.
**Wing 02 — Innovation and deployment:** R&D, own products and kits, field solutions, pilot and testing.
**Spine — Partnership, events and policy:** national competitions, industry partnership, policy and curriculum engagement.

**The operating loop.** An institution is identified, contacted and brought under agreement. A programme is delivered there as a cohort with assigned trainers, tracked attendance and a commissioned Learning Pod. Completion produces verifiable certificates and a closing report. The aggregate of those reports is the impact evidence that renews a partnership and funds the next round — while the innovation wing supplies kits that make each new lab cheaper.

**Test for every requirement:** does it help the loop close?

## 3. Organisation and governance

The partnership proposal specifies a five-person full-time team at BDT 100,000 monthly payroll. Three separations of duty are non-negotiable:

- **Applicant / reviewer** — no one decides their own application (already enforced by `rejectSelfDecision()`).
- **Submitter / verifier** — payment evidence and payment verification are different permissions and different insert-once records.
- **Delivery / evidence** — published impact figures are computed by the server from primary records; an auditor role reads everything and writes nothing.

**Safeguarding is a governance matter before it is a feature.** TechNova works with children from class 6. The inherited platform has no concept of a minor, a guardian or consent. M06 covers the system side; OD-05 covers what a system cannot supply — a named safeguarding lead and a written procedure, in place before the first school visit.

## 4. What we inherit

Cloudflare Worker + Hono + D1 + R2, React/Vite served same-origin. Governing rule: the browser is never the authority for approval state, identity numbers, payment state, completion state, certificate issuance, roles or deletion.

**Reuse without argument:** application-owned auth (PBKDF2, 100k iterations, digests only); permission-based authorization (49 permissions, 12 roles, resolved from the DB per request); the idempotent command pattern (reservation + mutation + audit + response in one DB batch — this is what makes concurrent approvals produce one winner); the submission pipeline with reference codes and hashed tracking tokens; sequential identity and certificate numbering from counter tables; server-snapshotted payment amounts; the encrypted email outbox; immutable audit and archival-only deletion enforced by triggers.

### Module disposition

| ID | Module | Wing | Disposition | Reqs |
| --- | --- | --- | --- | --- |
| M01 | Public website & content | Both | Extended | 7 |
| M02 | Accounts, identity & access | Both | Reused | 5 |
| M03 | Institution registry | Learning | New build | 6 |
| M04 | Programme & cohort management | Learning | New build | 7 |
| M05 | Learning Pod, assets & inventory | Learning | New build | 6 |
| M06 | Safeguarding & guardian consent | Learning | New build | 7 |
| M07 | Courses & learning platform | Learning | Reused | 5 |
| M08 | Events, competitions & national programmes | Spine | Extended | 6 |
| M09 | People: members, volunteers, trainers | Both | Extended | 6 |
| M10 | Applications & submissions | Both | Reused | 5 |
| M11 | Certificates & verification | Both | Extended | 5 |
| M12 | R&D projects & research | Innovation | Extended | 5 |
| M13 | Products, kits & orders | Innovation | New build | 6 |
| M14 | Partnerships, grants & donor reporting | Spine | New build | 6 |
| M15 | Impact measurement & reporting | Both | New build | 6 |
| M16 | Finance & ledger | Both | Extended | 6 |
| M17 | Administration, audit & governance | Both | Reused | 6 |

### Defects to fix before reuse

| ID | Defect | Detail | Severity |
| --- | --- | --- | --- |
| D-01 | Two data layers coexist | Newer pages call the versioned Worker API; the home page, gallery, members list, dashboard profile and blog editor still go through a Supabase-shaped compatibility shim, including realtime subscriptions. Migrate every remaining call before launch and delete the shim. | High |
| D-02 | Opportunity application omits CSRF | `POST /opportunities/:id/apply` is the only user-facing submission that does not send a CSRF token. | High |
| D-03 | Member blog posts bypass review | `/blog/write` inserts directly through the data shim instead of the reviewed submission API every other contribution uses. | High |
| D-04 | No route-level auth guard | Protected routes each gate themselves inside the page component. One missed guard is a data leak. Introduce a route-level guard. | Medium |
| D-05 | Staging carries placeholder configuration | Turnstile test keys and `.invalid` sender addresses are committed for the staging environment. They must never reach production. | Medium |
| D-06 | Light theme is unimplemented scaffolding | Tailwind is configured for class-based dark mode and next-themes is installed, but only one palette exists. Either implement both themes or remove the scaffolding. | Low |
| D-07 | Documentation lags the code | The implementation plan documents through phase 5 while migrations reach 0027 and the event lifecycle has shipped. Architecture decision records are misnumbered — 0001 to 0005 in one directory, 007 outside it, no 006. | Medium |
| D-08 | Duplicated CSRF logic | Three route files reimplement origin and CSRF checking inline instead of using the shared middleware. Behaviourally equivalent today; a divergence risk tomorrow. | Low |
| D-09 | Seeded but unused permissions | `submissions.assign`, `notifications.manage`, `membership.manage` and `volunteer.manage` exist in the database and are referenced by no route. | Low |
| D-10 | Footer contact details hard-coded | The footer hard-codes contact details that the contact page reads from settings. They will drift. | Low |

## 5. Functional requirements

MUST / SHOULD / MAY in the RFC 2119 sense.

### M01 — Public website & content  
`Extended` · Both wing

The public face of the organisation. Inherits the RUET IoT Club content engine — a JSON-envelope CMS (website_content_items) with typed detail tables, R2 media library, slug-addressed public routes and a generated sitemap — and adds bilingual delivery, which the club platform does not have.

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-01.1 | The site MUST present the organisation as two wings (learning, innovation) and one spine (partnership, events, policy). No page may frame TechNova as a school-lab programme alone. | Must |
| FR-01.2 | Every public page MUST be available in Bangla and English, with a persistent language switch and a `lang` attribute that follows the selection. Bangla is the default for school- and student-facing routes; English is the default for partner-, donor- and research-facing routes. | Must |
| FR-01.3 | Content collections MUST include: programmes, institutions (public directory), events, competitions, courses, projects, research, products, blog, partners, opportunities, people, gallery, reports. | Must |
| FR-01.4 | Each public entity MUST be addressed by a stable slug; internal APIs may use UUIDs. Any route retired later MUST be given an explicit redirect. | Must |
| FR-01.5 | The site MUST publish a public impact page rendering live figures from M15 — institutions reached, students trained, labs commissioned, devices built — with the reporting period and last-updated date stated on the page. | Must |
| FR-01.6 | An annual and quarterly report archive MUST be publicly downloadable as PDF, since donors and government counterparts will ask for it before they ask for anything else. | Should |
| FR-01.7 | Metadata (title, description, canonical, OG/Twitter, JSON-LD Organization + WebSite) MUST be generated per route from the environment-configured site URL, never hard-coded. | Must |

### M02 — Accounts, identity & access  
`Reused` · Both wing

Application-owned authentication carried over unchanged from the club platform: PBKDF2-HMAC-SHA256 at 100,000 iterations, opaque server-side sessions with only digests stored, exact-origin CSRF, Turnstile on public writes, D1 fixed-window rate limits, and an encrypted transactional-email outbox drained by a five-minute cron.

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-02.1 | One account MUST serve every relationship a person can hold with TechNova — learner, trainer, volunteer, member, teacher, guardian, partner representative, staff. Roles are grants on the account, never separate logins. | Must |
| FR-02.2 | Email verification MUST precede login. Password reset, verified email change, logout-all and deletion requests MUST revoke sessions exactly as the club platform does. | Must |
| FR-02.3 | Accounts belonging to school students MUST support a guardian-linked variant (see M06) in which the guardian's verified email is the recovery address. | Must |
| FR-02.4 | Account deletion MUST remain a reviewable request with immediate session revocation, never an unlogged hard delete. | Must |
| FR-02.5 | At least two fixed super administrators MUST exist at all times, protected at the database boundary against revocation, suspension and email change. | Must |

### M03 — Institution registry  
`New build` · Learning wing

The single largest gap in the inherited codebase. The club platform models individual people; TechNova's unit of work is the institution. Nothing in the RIC schema represents a school, its lab, its teachers or its cohorts, so this module is built from zero and everything in M04–M05 hangs off it.

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-03.1 | The system MUST hold an institution record with: legal name, EIIN or institution code, type (school / college / madrasah / polytechnic / university), division, district, upazila, address, geolocation, head-of-institution contact, and focal-teacher contact. | Must |
| FR-03.2 | An institution MUST move through a defined lifecycle: PROSPECT → CONTACTED → MOU_PENDING → ACTIVE → DORMANT → EXITED, with every transition carrying an actor, a timestamp and a reason. | Must |
| FR-03.3 | Institutions MUST be onboardable from three directions — public expression of interest, staff-entered field visit, and bulk import — all converging on the same record. | Must |
| FR-03.4 | Each institution MUST carry a signed-agreement register: MoU document, signing date, term, renewal date, and the named signatory on both sides. | Must |
| FR-03.5 | The registry MUST support geographic rollup to upazila, district and division so national coverage can be reported without manual counting. | Must |
| FR-03.6 | A public institution directory MUST publish only allowlisted fields — name, type, district, programmes running, year joined — and never a teacher's personal contact or any student data. | Must |

### M04 — Programme & cohort management  
`New build` · Learning wing

How a programme actually reaches students. A programme is a curriculum; a cohort is one delivery of it at one institution to one group of learners on a schedule, and it is the object trainers, teachers and reporting all revolve around.

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-04.1 | A programme MUST define: title, wing, target level (class 6–8, 9–10, college, university, teacher, professional), duration, session count, curriculum outline, required kit specification, and learning outcomes. | Must |
| FR-04.2 | A cohort MUST bind one programme to one institution with a start date, an end date, a session schedule, assigned trainers, a capacity, and a status (PLANNED / RUNNING / COMPLETED / CANCELLED). | Must |
| FR-04.3 | Enrolment in a cohort MUST record the participant, their class or year, and — for participants under 18 — a guardian consent reference (M06). | Must |
| FR-04.4 | Per-session attendance MUST be recordable offline-tolerantly by the trainer on a phone and reconciled when connectivity returns. | Must |
| FR-04.5 | Cohort completion MUST be computed by the server from attendance and assessment thresholds defined on the programme, never set by hand. | Must |
| FR-04.6 | A cohort MUST produce a closing report: attendance rate, completion rate, devices built, teacher feedback, and photographs cleared for use. | Should |
| FR-04.7 | The system MUST prevent double-booking a trainer across two cohorts whose sessions overlap. | Should |

### M05 — Learning Pod, assets & inventory  
`New build` · Learning wing

TechNova places physical hardware in institutions it does not own. Untracked, that hardware disappears, and the first partner audit becomes an embarrassment. This module makes every board, sensor and kit accountable to a named person at a named place.

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-05.1 | The system MUST maintain an item catalogue: component type, model, specification, unit cost, supplier, and the programmes that require it. | Must |
| FR-05.2 | A Learning Pod MUST be a tracked asset assigned to an institution, with a commissioning date, contents manifest, custodian teacher, and condition status. | Must |
| FR-05.3 | Every stock movement — received, issued to pod, returned, damaged, written off, transferred — MUST be an immutable ledger entry naming the actor and the reason. | Must |
| FR-05.4 | Stock levels MUST be queryable per warehouse and per pod, with a reorder threshold that raises a task when crossed. | Must |
| FR-05.5 | A periodic physical verification MUST be recordable per pod, producing a variance list against the manifest. | Must |
| FR-05.6 | Where a component was supplied by a partner under a sponsorship, the ledger entry MUST carry that partner reference so partner-funded stock can be reported back to them. | Must |

### M06 — Safeguarding & guardian consent  
`New build` · Learning wing

TechNova works with children from class 6. The inherited platform was built for a university club and contains no concept of a minor, a guardian or consent scope. This module is a legal and ethical precondition for the school programme, not an enhancement.

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-06.1 | Any participant record with an age or class indicating under-18 MUST be flagged as a minor and MUST NOT be publicly listed under any circumstance. | Must |
| FR-06.2 | A guardian consent record MUST exist before a minor participates, capturing: guardian name, relationship, verified contact, consent scope (participation / photography / publication / data retention), date, and the method of capture (digital signature or scanned paper form). | Must |
| FR-06.3 | Consent MUST be withdrawable by the guardian at any time, and withdrawal MUST propagate — removing the participant's images from published galleries and suppressing their data from public output within a defined SLA. | Must |
| FR-06.4 | Photographs and video that identify a minor MUST NOT be published unless a valid publication consent is on file, and the media record MUST hold the reference to that consent. | Must |
| FR-06.5 | Every trainer and volunteer who will be present with students MUST have a recorded safeguarding briefing acknowledgement and a code-of-conduct acceptance before being assignable to a cohort. | Must |
| FR-06.6 | A safeguarding incident MUST be reportable through a restricted channel visible only to a named safeguarding lead and the super administrators, with an immutable case log. | Must |
| FR-06.7 | Minor participant data MUST have a stated retention period, after which it is reduced to aggregate counts. | Must |

### M07 — Courses & learning platform  
`Reused` · Learning wing

The club platform's LMS transfers almost intact: courses with modules, lessons and typed content blocks; enrolment with server-computed completion; paid enrolment gated on verified payment; progress per lesson. Two additions are required for TechNova's audience.

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-07.1 | The existing course → module → lesson → content structure and server-recomputed completion MUST be reused unchanged. | Must |
| FR-07.2 | Courses MUST support Bangla content and Bangla-language metadata as first-class, not as a translation afterthought. | Must |
| FR-07.3 | Course content MUST be usable on low-bandwidth connections: downloadable lesson PDFs, and video hosted so that a 3G connection in a district town can complete a lesson. | Should |
| FR-07.4 | A teacher-training track MUST exist with its own completion criteria and its own certificate type, distinct from the student track. | Must |
| FR-07.5 | Paid enrolment MUST continue to require server-verified payment before any lesson progress is accepted. | Must |

### M08 — Events, competitions & national programmes  
`Extended` · Spine wing

The inherited event model is unusually complete — location modes, capacity guards, registration and payment states, attendance marking, and a per-event certificate policy. What it does not model is a multi-stage national competition, which is exactly what TechNova has committed to running.

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-08.1 | The existing event model MUST be reused, including the capacity trigger, registration/payment/attendance state machine and certificate policy flags. | Must |
| FR-08.2 | A competition MUST support multiple rounds (e.g. school → district → divisional → national) with progression rules, and a team entity as well as an individual entrant. | Must |
| FR-08.3 | Judging MUST be supported: named judges, a rubric with weighted criteria, per-judge scoring, and a computed aggregate that no single judge can overwrite. | Must |
| FR-08.4 | Results MUST be publishable per round with an audit trail, and a scoring dispute MUST be recordable and resolvable. | Should |
| FR-08.5 | Events MUST record their host institution and district so event activity feeds national coverage reporting. | Must |
| FR-08.6 | The `/events/register` route MUST NOT depend on router state for identity, as it currently does in the club platform. | Must |

### M09 — People: members, volunteers, trainers  
`Extended` · Both wing

The membership and volunteer domains carry over whole — separate identity namespaces, draft/submit/cancel/renew/close lifecycles, frozen submitted content, server-allocated identity numbers from per-batch counters. TechNova adds a third population the club never had: paid and volunteer trainers deployed to institutions.

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-09.1 | Membership and volunteering MUST remain separate domains with independent identity namespaces and independent counters, as established in the club platform. | Must |
| FR-09.2 | Identity numbers MUST be allocated inside the same database batch as the approval decision, from a counter table, never by MAX()+1 and never from the browser. | Must |
| FR-09.3 | A trainer record MUST exist holding: competency areas, programmes certified to deliver, districts available in, safeguarding clearance status (M06), and deployment history. | Must |
| FR-09.4 | Trainer assignment to a cohort MUST be blocked unless safeguarding clearance and programme certification are both current. | Must |
| FR-09.5 | Volunteer hours MUST be recordable against cohorts and events, and reportable per volunteer for recognition and per programme for donor reporting. | Should |
| FR-09.6 | A reviewer MUST NOT be able to decide their own application, and the applicant/reviewer and submitter/verifier separations MUST be preserved. | Must |

### M10 — Applications & submissions  
`Reused` · Both wing

The unified submission pipeline is one of the strongest pieces of the inherited platform: a reference code, a hashed tracking token that lets a guest follow their submission without an account, email verification for guests, an immutable event timeline, magic-byte-validated attachments and a twelve-state review workflow. It transfers as-is with new submission types.

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-10.1 | The existing submission pipeline MUST be reused, including reference codes, hashed tracking tokens, guest email verification, the immutable timeline and attachment validation. | Must |
| FR-10.2 | Submission types MUST be extended to include: institution expression of interest, trainer application, partnership proposal, sponsorship offer, product enquiry, and grant enquiry. | Must |
| FR-10.3 | Every submission type MUST have a named owning role and a stated first-response target; unassigned submissions past that target MUST appear on an escalation queue. | Must |
| FR-10.4 | The opportunity application endpoint MUST enforce CSRF, which the inherited implementation omits. | Must |
| FR-10.5 | Member-authored blog posts MUST pass through the reviewed submission API rather than writing directly through the data shim, as the inherited implementation does. | Must |

### M11 — Certificates & verification  
`Extended` · Both wing

Certificates are how a programme becomes a credential a student can show. The inherited system issues sequential numbers from a year counter inside one atomic batch, supports course and event domains, exposes a reduced public verification projection and supports revocation. TechNova needs two more domains and a bilingual artefact.

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-11.1 | The existing certificate request → eligibility re-check → sequential issuance → public verification → revocation flow MUST be reused. | Must |
| FR-11.2 | Certificate domains MUST be extended to COHORT (programme completion at an institution) and COMPETITION (placement), alongside COURSE and EVENT. | Must |
| FR-11.3 | Certificates MUST be renderable bilingually and MUST carry a QR code resolving to the public verification URL. | Must |
| FR-11.4 | Teacher-training certificates MUST be a distinct type, and an institution MUST be able to see how many of its teachers hold one. | Should |
| FR-11.5 | Certificate issuance MUST remain server-owned; no browser path may create a certificate or allocate a number. | Must |

### M12 — R&D projects & research  
`Extended` · Innovation wing

The innovation wing needs its work visible and traceable. Project and research modules carry over; what is missing is the path from a lab prototype to something with a bill of materials, a version and a field deployment.

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-12.1 | The existing project and research records, review workflow and document handling MUST be reused. | Must |
| FR-12.2 | An R&D project MUST additionally hold: technology readiness level, bill of materials, unit cost estimate, funding source, and the intended product or deployment it feeds. | Must |
| FR-12.3 | Prototype versions MUST be tracked with a revision history and a field-test log recording site, date, result and defects found. | Must |
| FR-12.4 | Intellectual-property status MUST be recordable per project: ownership, licence, any partner claim, and any publication embargo. | Must |
| FR-12.5 | Research outputs MUST link to the cohorts, institutions or field deployments that produced their data, where applicable. | Should |

### M13 — Products, kits & orders  
`New build` · Innovation wing

The innovation wing is meant to earn, and earning requires a catalogue, a price, an order and a fulfilment record. None of this exists in the club platform, which has no commercial dimension at all.

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-13.1 | A product MUST hold: SKU, name, description, bill of materials link, unit cost, list price, institutional price, stock position and lifecycle status. | Must |
| FR-13.2 | An order MUST support institutional and individual buyers, capture a delivery address and district, and move through PLACED → CONFIRMED → PAID → DISPATCHED → DELIVERED → CLOSED, with CANCELLED and RETURNED branches. | Must |
| FR-13.3 | Order payment MUST reuse the inherited payment-evidence and finance-verification pattern: expected amount snapshotted server-side, buyer submits only method and reference, a separate role verifies. | Must |
| FR-13.4 | A quotation MUST be issuable to an institution or partner and convertible to an order without re-keying. | Should |
| FR-13.5 | Every fulfilled order MUST decrement inventory (M05) in the same transaction as the dispatch record. | Must |
| FR-13.6 | Product margin MUST be reportable per SKU and per period, since the sustainability argument rests on it. | Must |

### M14 — Partnerships, grants & donor reporting  
`New build` · Spine wing

The club platform has a partner directory. TechNova needs a partnership as an obligation with money, deliverables and a reporting deadline attached — because that is what an industry partner or a grant-making body will hold it to.

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-14.1 | A partnership MUST hold: partner organisation, type (component supplier / industry / government / development / academic), agreement document, term, named contacts on both sides, and renewal date. | Must |
| FR-14.2 | Committed contributions MUST be itemised — cash, components, mentorship hours, venue, equipment — each with a value, a delivery schedule and a received-to-date position. | Must |
| FR-14.3 | Deliverables owed to a partner MUST be tracked with due dates and evidence, and an approaching or missed deliverable MUST raise a task. | Must |
| FR-14.4 | A partner-facing portal MUST let an authenticated partner representative see, for their partnership only: contributions received, activities delivered, impact figures attributable to them, and the report archive. | Should |
| FR-14.5 | Grant reporting MUST be producible per partner per period as an exportable pack: narrative, figures, financial summary and evidence annexes. | Must |
| FR-14.6 | A collaboration submission (M10) MUST be convertible into a partnership record without re-entry, as the inherited platform already does for partner profiles. | Should |

### M15 — Impact measurement & reporting  
`New build` · Both wing

Everything TechNova asks of a partner, a ministry or a donor will be answered with a number. Those numbers must come from the system that recorded the work, not from a spreadsheet assembled the night before the meeting.

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-15.1 | A defined indicator set MUST be maintained with, for each indicator: definition, unit, data source, collection frequency, baseline and target. Minimum set — institutions engaged, labs commissioned, students trained, teachers trained, female participation rate, devices built, competitions held, districts covered, volunteer hours, revenue by line. | Must |
| FR-15.2 | Indicator values MUST be computed from primary records (cohorts, attendance, inventory, orders, finance), never entered by hand, and every published figure MUST be traceable to the records behind it. | Must |
| FR-15.3 | Participation MUST be disaggregable by gender, class level, institution type, district and programme. | Must |
| FR-15.4 | A period report (monthly, quarterly, annual) MUST be generatable as a PDF pack in Bangla and English. | Must |
| FR-15.5 | Pre- and post-programme assessment scores MUST be recordable per cohort so learning gain, not just attendance, can be evidenced. | Should |
| FR-15.6 | Published impact figures MUST state their reporting period and the date they were computed. | Must |

### M16 — Finance & ledger  
`Extended` · Both wing

The inherited finance layer is better than most organisations of this size will build: payments mirror automatically into an immutable transaction ledger by database trigger, evidence is frozen, and verification is a separate insert-once decision. TechNova adds the budget side.

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-16.1 | The existing ledger, payment-evidence and verification-decision model, including the automatic mirroring triggers, MUST be reused. | Must |
| FR-16.2 | A budget MUST be definable per period and per programme or grant, and actuals MUST be reportable against it with variance. | Must |
| FR-16.3 | Expenses MUST be claimable with receipt attachment, routed for approval against a stated authority threshold, and posted to the ledger only on approval. | Must |
| FR-16.4 | Payroll for the operational team MUST be recordable as a recurring committed cost, without storing bank account numbers in the platform. | Must |
| FR-16.5 | Revenue MUST be attributable to a line — product sales, course fees, event fees, grants, sponsorship, membership — so the sustainability model can be evidenced. | Must |
| FR-16.6 | Restricted funds MUST be distinguishable from unrestricted, and restricted spend MUST be reportable against its grant. | Must |

### M17 — Administration, audit & governance  
`Reused` · Both wing

The governance layer transfers without modification and is the reason this codebase is worth reusing at all: permission-based authorization resolved from the database on every privileged request, immutable audit events written in the same batch as the mutation they describe, and critical invariants enforced at the database boundary rather than trusted to application code.

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-17.1 | Every privileged route MUST require an explicit named permission, resolved from the database on each request; role-name checks in handler code are prohibited. | Must |
| FR-17.2 | Every privileged mutation MUST carry a human-readable reason and an idempotency key, and MUST write its audit event in the same atomic batch as the state change. | Must |
| FR-17.3 | Audit events MUST be append-only and permissions immutable, enforced by database triggers, not by convention. | Must |
| FR-17.4 | Deletion MUST be archival everywhere. A permanent-deletion capability, if ever built, MUST have its own permission, confirmation ceremony and retention review. | Must |
| FR-17.5 | The last-active-super-administrator invariant MUST be preserved. | Must |
| FR-17.6 | An auditor role MUST exist with read access to finance, inventory, impact and audit logs and no write capability anywhere. | Must |

## 6. Roles and permissions

| Role key | Title | Kind | Scope | Permission envelope |
| --- | --- | --- | --- | --- |
| `SUPER_ADMIN` | Super administrator | Staff | Everything, including role administration | All permissions; non-delegable super-admin authority; at least two, protected at the database boundary |
| `PROGRAM_DIRECTOR` | Programme director · প্রোগ্রাম ডিরেক্টর | Staff | Cross-wing oversight | Read everything; approve institutions, partnerships and budgets; cannot verify finance |
| `PROGRAM_MANAGER` | Programme manager (operations lead) · প্রোগ্রাম ম্যানেজার | Staff · salaried | Learning wing delivery | institution.manage, cohort.manage, trainer.assign, event.manage, impact.read |
| `TECHNICAL_LEAD` | Technical lead — IoT & robotics · টেকনিক্যাল লিড | Staff · salaried | Curriculum, labs, R&D | programme.manage, lab.manage, inventory.manage, project.manage, research.manage |
| `ENGAGEMENT_OFFICER` | School engagement & training officer · স্কুল এনগেজমেন্ট অফিসার | Staff · salaried | Institutions and delivery | institution.manage, cohort.manage, attendance.record, submissions.read |
| `LOGISTICS_COORDINATOR` | Event & logistics coordinator · ইভেন্ট ও লজিস্টিকস কো-অর্ডিনেটর | Staff · salaried | Events and stock movement | event.manage, inventory.manage, order.fulfil |
| `CONTENT_OFFICER` | Content & documentation officer · কনটেন্ট ও ডকুমেন্টেশন অফিসার | Staff · salaried | Public content and reporting | content.manage, content.publish, impact.read, report.manage |
| `FINANCE_MANAGER` | Finance manager · অর্থ ব্যবস্থাপক | Staff | Money | finance.read, finance.verify, finance.manage, budget.manage — and nothing that lets them also approve what they verify |
| `SAFEGUARDING_LEAD` | Safeguarding lead · সেফগার্ডিং লিড | Staff | Child protection | safeguarding.manage, consent.read, incident.manage — the only role besides super admin that can open an incident case |
| `TRAINER` | Trainer · প্রশিক্ষক | Field · paid or volunteer | One or more cohorts | cohort.read (assigned only), attendance.record, participant.read (assigned only) |
| `MENTOR` | Mentor · মেন্টর | Volunteer | Projects and teams | project.read, people.read |
| `INSTITUTION_COORDINATOR` | Institution coordinator (focal teacher) · ফোকাল শিক্ষক | External | Their own institution | institution.read (own), cohort.read (own), pod.read (own), participant.read (own) |
| `PARTNER_REP` | Partner representative · পার্টনার প্রতিনিধি | External | Their own partnership | partnership.read (own), report.read (own) — no access to any other partner's data |
| `GUARDIAN` | Guardian · অভিভাবক | External | Their own child | consent.manage (own child), participant.read (own child) |
| `MEMBER` | Member · সদস্য | Community | Own record | Own membership, courses, certificates, submissions |
| `AUDITOR` | Auditor · নিরীক্ষক | Oversight | Read-only, wide | finance.read, inventory.read, impact.read, audit.read — no write permission anywhere |

### New permission namespaces

Extending the inherited 49 permissions. Three actions are deliberately separated from their namespace's manage permission because they are irreversible or sensitive: `inventory.writeoff`, `attendance.amend`, `incident.manage`.

| Namespace | Permission keys | Covers |
| --- | --- | --- |
| `institution` | `institution.read, institution.manage, institution.approve` | Institution registry and lifecycle |
| `programme` | `programme.read, programme.manage` | Curriculum definitions |
| `cohort` | `cohort.read, cohort.manage, cohort.close` | Delivery of a programme at an institution |
| `attendance` | `attendance.record, attendance.amend` | Per-session presence; amend is separately gated |
| `lab` | `lab.read, lab.manage, lab.verify` | Learning Pods and physical verification |
| `inventory` | `inventory.read, inventory.manage, inventory.writeoff` | Stock and movements; write-off separately gated |
| `trainer` | `trainer.read, trainer.manage, trainer.assign` | Trainer roster and deployment |
| `safeguarding` | `safeguarding.read, safeguarding.manage, consent.read, consent.manage, incident.manage` | Child protection; the most tightly held namespace |
| `product` | `product.read, product.manage` | Catalogue |
| `order` | `order.read, order.manage, order.fulfil` | Sales and dispatch |
| `partnership` | `partnership.read, partnership.manage, partnership.report` | Agreements, contributions, deliverables |
| `impact` | `impact.read, impact.manage` | Indicators and their definitions |
| `report` | `report.read, report.manage, report.publish` | Period reports and the public archive |
| `budget` | `budget.read, budget.manage, expense.approve` | Budgets and expense authority |

## 7. Non-functional requirements

The inherited docs state no performance budget, name no accessibility level, and have no internationalisation. Survivable for a university club; not for an organisation whose users are schoolteachers on district mobile data reading Bangla.

| ID | Class | Requirement | Priority |
| --- | --- | --- | --- |
| NFR-01 | Performance | First Contentful Paint under 1.8 s and Largest Contentful Paint under 2.5 s on a simulated 3G connection on a mid-range Android device, measured on the home, programme and institution-directory routes. The inherited platform states no performance budget at all; this one does, because its audience is on district-town mobile data. | Must |
| NFR-02 | Performance | Initial JavaScript payload under 200 KB compressed for public routes. Admin and dashboard code lazy-loaded. | Must |
| NFR-03 | Accessibility | WCAG 2.1 level AA, stated as a target and verified by an automated check in continuous integration plus a manual keyboard and screen-reader pass per release. The inherited platform practises accessibility without naming a level; naming it makes it testable. | Must |
| NFR-04 | Accessibility | Minimum 44 px touch targets on public surfaces, 40 px in administrative surfaces; status never conveyed by colour alone; reduced-motion honoured. | Must |
| NFR-05 | Localisation | Full Bangla and English interface and content, with Bangla as the default for school-facing routes. Bengali numerals where the surrounding text is Bangla. Dates in Asia/Dhaka. | Must |
| NFR-06 | Availability | 99.5% monthly availability for public routes. Degraded operation acceptable for administrative routes during a migration window announced in advance. | Should |
| NFR-07 | Offline tolerance | Attendance capture and field data entry MUST function without connectivity and synchronise on reconnection, because rural school connectivity cannot be assumed. | Must |
| NFR-08 | Security | Every privileged mutation authenticated, origin-checked, CSRF-protected, permission-gated, idempotent and audited — the inherited standard, retained without relaxation. | Must |
| NFR-09 | Data protection | Personal data of minors is the highest-sensitivity class: never public, access-logged, retention-limited, and removable on guardian withdrawal. | Must |
| NFR-10 | Backup & recovery | Daily automated database export retained 30 days, weekly retained 12 weeks. Recovery point objective 24 hours, recovery time objective 4 hours. A named backup owner MUST exist before production launch — an outstanding blocker inherited from the club platform. | Must |
| NFR-11 | Auditability | Any published impact figure MUST be reproducible from primary records at any later date. | Must |
| NFR-12 | Portability | No dependency on a single vendor's proprietary data format. Database exports in plain SQL, media addressable by key. | Should |
| NFR-13 | Cost | Infrastructure cost at 100 institutions and 10,000 registered users MUST stay within a stated monthly ceiling; the Cloudflare Workers, D1 and R2 stack was chosen partly for this. | Should |

## 8. Technical architecture

Keep the inherited stack: Cloudflare Workers + Hono at `/api/v1`, D1 with forward-only migrations, R2, Worker Static Assets serving React/Vite same-origin, Turnstile, Cloudflare Email Service behind a replaceable boundary. Node 22, TypeScript, Tailwind, Zod, Vitest in the real Workers runtime.

**Why keep it.** Same-origin delivery removes a whole class of auth problem. The edge runtime keeps latency low across Bangladesh with no regional infrastructure. The cost profile suits a BDT 100,000/month payroll. And the invariants that matter — immutable audit, atomic allocation, single-winner concurrency — are implemented and tested against that exact runtime.

**Codebase strategy (OD-03).** Fork for phase 0; extract the shared core (auth, authz, audit, idempotency, submissions, payments, certificates) into a package serving both organisations once phase 2 is stable. Forking and never extracting means maintaining two copies of security-critical code, which is how one quietly falls behind.

**Data residency (OD-06).** D1 places data outside Bangladesh. Confirm this is acceptable for a government partnership before that conversation, not during it.

## 9. Delivery plan — 36 weeks

**P0 · Decisions & foundation** (4 weeks)  
Confirm the outstanding owner decisions (below). Fork the club platform, strip club-specific branding and content, fix D-01 through D-05, stand up TechNova environments, domains, secrets and backup ownership.  
*Exit:* Platform runs under TechNova identity with no inherited defects rated High, and a named backup owner exists.

**P1 · Institutions & safeguarding** (6 weeks)  
M03 institution registry, M06 safeguarding and guardian consent, and the bilingual layer (NFR-05). Nothing involving students goes live before consent does.  
*Exit:* An institution can be onboarded end to end, and no minor can be enrolled without a consent record.

**P2 · Delivery** (6 weeks)  
M04 programmes and cohorts, M05 Learning Pods and inventory, M09 trainer roster and deployment, offline attendance (NFR-07).  
*Exit:* A cohort can be planned, delivered, attended, closed and reported without a spreadsheet.

**P3 · Credentials & public site** (5 weeks)  
M07 course adaptations, M11 certificate domains and bilingual artefacts, M01 public site including the impact page.  
*Exit:* A student completing a cohort receives a verifiable bilingual certificate; the public site tells the two-wing story.

**P4 · Innovation wing** (6 weeks)  
M12 R&D extensions, M13 products, kits and orders, M16 budget and expense layer.  
*Exit:* A kit can be catalogued, quoted, ordered, paid for, dispatched and margin-reported.

**P5 · Partners & evidence** (5 weeks)  
M14 partnerships, contributions, deliverables and partner portal; M15 indicators and period reports.  
*Exit:* A grant report can be produced from the system with every figure traceable to primary records.

**P6 · Scale** (4 weeks)  
M08 multi-round competitions and judging; geographic rollup; performance and accessibility gates (NFR-01 to NFR-04) enforced in continuous integration.  
*Exit:* A national competition can run across four rounds, and the release gate blocks on performance and accessibility.

## 10. Open decisions

**OD-01 — Legal form**  
Is TechNova a not-for-profit, a company, or a project operating under the RUET IoT Club? This determines the Facebook category, the partnership contract template, whether product revenue is taxable, and whether a grant-making body can fund it at all. Nothing in the platform is blocked by it, but every partner conversation is.

**OD-02 — Relationship to the RUET IoT Club**  
Is the club the parent, a founding partner, or a delivery arm? The platform can model either, but the MoU template and the governance section depend on the answer.

**OD-03 — Codebase strategy**  
Fork the club platform, or extract the reusable core into a shared library serving both? A fork is faster now and doubles the maintenance later. Recommendation: fork for phase 0, extract the authentication, authorization, audit and submission core into a shared package once phase 2 is stable.

**OD-04 — Fee model**  
The club inherited a BDT 300 membership fee that its own architecture decision record flags as needing owner confirmation. TechNova must decide independently what, if anything, students, institutions and professionals pay.

**OD-05 — Safeguarding policy owner**  
Who is the named safeguarding lead, and what happens in the first hour after an incident is reported? This must be answered by a person before phase 1 ships, not by a system.

**OD-06 — Data residency**  
Cloudflare D1 places data outside Bangladesh. Confirm this is acceptable for a government partnership before that conversation, not during it.

**OD-07 — Backup owner**  
Inherited blocker. A named individual must own backup and rollback before any production deployment.

## 11. Risks

| ID | Risk | Impact | Likelihood | Response |
| --- | --- | --- | --- | --- |
| R-01 | Scope outruns the team | High | Certain | Five salaried people cannot deliver seventeen modules. The phase plan is sequenced so each phase is independently useful; resist starting phase 4 before phase 2 is closed. |
| R-02 | Hardware placed in institutions goes missing | High | Likely | M05 exists for this reason. Physical verification per pod, a named custodian teacher, and partner-funded stock tagged to its partner. |
| R-03 | A safeguarding incident with no process behind it | Severe | Possible | M06 and OD-05. This is the one risk that can end the organisation, and it is entirely preventable by having a policy and a named person before the first school visit. |
| R-04 | Claiming national scale before achieving it | Medium | Likely | Impact figures computed from primary records, published with their period and computation date, and never rounded up in a partner deck. |
| R-05 | Partner dependency | High | Possible | A single component supplier withdrawing stalls every lab. Two supplier relationships before scaling beyond ten institutions. |
| R-06 | Grant-funded staff without grant-funded runway | High | Possible | M16 restricted-fund tracking, and a stated minimum runway below which hiring pauses. |
| R-07 | The platform becomes the work | Medium | Possible | Every module here must earn its place by removing manual effort. If a module is being built because it is interesting rather than because someone is currently doing it by hand, defer it. |