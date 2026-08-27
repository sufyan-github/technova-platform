# ADR-0008: Adopt Cloudflare hosting with Turso authority and Convex public realtime projections

**Status:** Accepted
**Date:** 2026-08-27
**Decider:** TechNova product owner

## Context

The product owner approved a move from the inherited D1-only design to a hybrid architecture using Cloudflare hosting, Turso as the relational database, and Convex as a backend realtime service. The platform already has 28 forward-only SQLite migrations and security-critical D1 batches for authentication, permission resolution, payments, workflow decisions, audit records, and idempotency.

Convex queries and mutations transact against the Convex database. Calls to an external SQL database occur outside that transaction boundary. Therefore, making Convex the write coordinator for Turso would weaken the existing rule that a privileged mutation, its idempotency record, and its audit event commit together.

## Decision

- Cloudflare Workers Static Assets hosts the React/Vite application.
- The same-origin Hono Worker remains the only authoritative public API.
- Turso is the authoritative relational database in staging and production.
- R2 remains authoritative for object bytes.
- The Worker uses a D1-compatible Turso adapter so the existing validation, authorization, audit, idempotency, and batching behavior remains unchanged.
- Local Worker regression tests continue to use D1. A separate libSQL suite replays every migration and verifies the adapter and atomic batch rollback behavior.
- Convex stores only a derived projection of already-public content activity. A durable Turso outbox delivers projection events at least once, and Convex deduplicates them by source event ID.
- Convex never stores credentials, private submissions, payment evidence, roles, session records, minors' information, or authoritative workflow state.
- A Convex failure must not roll back or prevent an authoritative Turso write. Failed projection delivery is retried from the outbox.

This decision supersedes ADR-0001 only where ADR-0001 selects D1 as the staging and production system of record. The same-origin Worker boundary and R2 decision remain in force.

## Options considered

### Cloudflare Worker directly accessing Turso, Convex for public projections

| Dimension | Assessment |
|---|---|
| Transaction integrity | High; critical SQL batches remain atomic in one database |
| Migration complexity | Medium; compatibility adapter limits route churn |
| Realtime capability | High for public projections, without private-data duplication |
| Operational complexity | Medium; three managed services and an outbox |

### Convex actions coordinating all Turso access

| Dimension | Assessment |
|---|---|
| Transaction integrity | Low across Convex and Turso |
| Migration complexity | High; API, auth, retry, and transaction logic require redesign |
| Realtime capability | High |
| Operational complexity | High; every SQL request crosses an additional backend boundary |

### Convex as both backend and database

| Dimension | Assessment |
|---|---|
| Transaction integrity | High inside Convex, but requires a complete domain rewrite |
| Migration complexity | Very high; 28 relational migrations and trigger invariants are replaced |
| Realtime capability | Native |
| Requirement fit | Low; Turso would no longer be the authoritative database |

## Consequences

- Turso and Convex staging projects, scoped credentials, and backup owners are required before staging deployment.
- The Turso URL, Turso token, Convex site URL, and Convex ingest token are server-only secrets.
- D1 remains a local test harness rather than a staging or production dependency.
- Projection delivery is eventually consistent and must be monitored separately from authoritative commands.
- A future private realtime feature requires a separate authentication ADR; public Convex queries must never be extended to private user data by convenience.

## Action items

1. [x] Add the Turso compatibility boundary and libSQL regression suite.
2. [x] Add the public-content projection outbox and Convex idempotent ingestion service.
3. [x] Provision isolated Turso and Convex staging projects and configure scoped secrets.
4. [x] Apply all Turso migrations to staging and verify migration state.
5. [x] Deploy the Cloudflare staging Worker and run remote smoke tests.
6. [ ] Obtain explicit product-owner confirmation before production deployment.

## Staging evidence

Validated on 2026-08-28:

- Turso database `technova-staging` has all 29 forward-only migrations applied.
- Convex deployment `precious-scorpion-959` has the projection schema and functions deployed with a least-privilege deploy key.
- Cloudflare Worker `technova-platform-staging` is available at `https://technova-platform-staging.ruet-iot-club-platform.workers.dev` with the `technova-staging` R2 bucket.
- Remote probes passed for the homepage, representative SPA routes, API metadata, health, Turso readiness, projects, blogs, public settings, robots, and sitemap.
- Convex rejected an unauthenticated projection, accepted an authenticated projection, and deduplicated the repeated source event.
- A synthetic Turso outbox event was delivered through the deployed Worker to Convex with zero retry attempts and no recorded error.
- The two documented fixed staging super administrators were provisioned through the one-time bootstrap endpoint, authenticated successfully, logged out after verification, and require a password change on first use.
