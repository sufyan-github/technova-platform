# TechNova Codex Working Agreement

This repository is governed by `docs/TNV-ORD-001.md` and the ordered goal ledger in `docs/TNV-CGL-001.md`. Work on one ledger goal per branch and pull request, in ledger order, unless the product owner explicitly changes that order.

## Non-negotiable platform rules

1. Never trust browser-provided approval, identity, payment, completion, certificate, role, or deletion state. The server owns those decisions and rejects client attempts to set them with HTTP 422.
2. Every privileged route resolves an explicit permission from D1. Role-name checks are not authorization.
3. Every privileged mutation and its audit event execute in the same D1 batch. Require a reason and an idempotency key.
4. Database migrations are forward-only. Never edit an applied migration, and take a backup before applying migrations remotely.
5. Deletion is archival unless the governing requirements explicitly demand otherwise.
6. Use strict request schemas and reject unknown fields.
7. Do not widen the generic `/data/query`, `/data/mutate`, or `/data/rpc` surfaces.
8. Treat minors' data as the platform's highest-sensitivity data and never expose it publicly.
9. Frontend permission gating is presentation only; server authorization remains mandatory.
10. Every privileged route needs tests for denial, success, idempotent replay, conflict, and immediate permission revocation.

## Change discipline

- Preserve existing authentication, authorization, audit, idempotency, and migration invariants unless the active goal explicitly changes them.
- Do not hard-code credentials, secrets, or fixed administrator identities. Use environment configuration and Cloudflare secrets where appropriate.
- Keep production resource identifiers out of local defaults. Use explicit Cloudflare environments for staging and production.
- Run the goal's acceptance checks before committing, and record any intentionally untested remote mutation.
