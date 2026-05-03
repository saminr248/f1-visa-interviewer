# ADR 0013: Audit Logging System with Datadog SIEM

- **Status:** Accepted
- **Date:** 2026-05-03
- **Deciders:** Samin

## Context

The application had no audit trail. There was no way to answer basic security questions: who accessed a private chat, when was a session deleted, did an unauthorized user attempt to read someone else's interview? The threat model (`docs/threat-model.md`) documents risks — broken access control (T-5), privilege escalation, PII exposure — but nothing recorded whether these events occurred in production.

Without server-side audit logging, incident response is blind. If a user's interview data were accessed by a third party, there would be no forensic evidence to investigate with. For a security-focused portfolio, this is the most visible gap after CI/CD scanning: every security engineering job posting reviewed for this project listed audit logging and SIEM integration as core responsibilities.

There were two separate problems to solve: (1) **durable storage** — a permanent, queryable record of what happened, and (2) **observability** — the ability to monitor trends, detect anomalies, and receive alerts without writing SQL by hand.

## Decision

Implement a dual-write audit system: every security-relevant event is written to a Postgres `AuditLog` table (primary store) and forwarded to Datadog (observability layer).

### What is instrumented

Events are categorized by action, resource, and outcome (`success` / `denied` / `error`):

| Action | Trigger |
|---|---|
| `chat.post` | POST /api/chat — auth failure, rate limit, forbidden access |
| `chat.delete` | DELETE /api/chat — auth failure, forbidden, success |
| `history.deleteAll` | DELETE /api/history |
| `messages.read.denied` | GET /api/messages — private chat, wrong owner |
| `interview.start` | `startInterview()` server action |
| `interview.context` | `submitApplicantContext()` — auth failures and success |
| `interview.verdict` | `submitVerdict` AI tool — decision, confidence, and normalized score |

Each log record captures: `userId`, `action`, `resource`, `resourceId`, `outcome`, `ip`, and a `metadata` JSON bag for event-specific detail.

### Postgres as primary store

The `AuditLog` table is added to the existing Neon/Postgres database via Drizzle migration. No new infrastructure is introduced. SQL gives full ad-hoc forensics without a third-party dependency:

```sql
SELECT * FROM "AuditLog"
WHERE outcome = 'denied'
ORDER BY timestamp DESC
LIMIT 50;
```

DB retention is permanent and under our control — not subject to a vendor's free-tier limits.

### Datadog as the SIEM layer

Logs are forwarded to Datadog via the HTTP Logs Intake API (`https://http-intake.logs.datadoghq.com/api/v2/logs`). Datadog provides dashboards, full-text log search, and alerting without writing SQL, and is already in the stack via `@datadog/browser-rum`.

**Datadog vs. alternatives:**

| Option | Why not chosen |
|---|---|
| Elastic Stack | Correct choice for a dedicated SIEM home lab (Tier 2 roadmap), but operationally heavy for a Vercel-hosted app — requires a running cluster, index management, and Kibana config |
| Splunk | Enterprise pricing and setup overhead; no learning advantage over Datadog at this scale |
| Grafana Loki | Requires running a Loki instance; adds infrastructure with no portfolio advantage given Datadog is already present |
| Datadog | Already in the stack, free tier sufficient for low-volume portfolio traffic, zero new infrastructure |

**Why the HTTP Logs API, not a library:**

`dd-trace` (Datadog's Node.js APM agent) requires a long-running process to attach to. Vercel is serverless — functions are ephemeral and cannot run a persistent agent. `@datadog/browser-logs` runs in the browser; audit events are server-side security records that must not be client-generated, since users could forge them. The HTTP Logs API is a single `fetch` call from any serverless function — no new npm dependency needed.

### Non-blocking delivery via `after()`

All audit writes use `logAudit()`, which wraps both the DB insert and the Datadog call inside Next.js `after()`. This queues the work to run after the HTTP response is sent to the client.

**Why `after()` over alternatives:**

- **Inline `await`**: Adds latency to every instrumented request. Unacceptable — a user waiting for an interview verdict should not wait for a log write.
- **Unawaited `Promise`** (fire-and-forget): Non-blocking, but errors are silently swallowed; on Vercel, the runtime may kill the function before the promise resolves.
- **Middleware hook**: Runs on every request, not just instrumented ones, and still adds latency to the request path.
- **`after()`**: Runs after the response is committed, within the function's lifetime on Vercel. Errors are caught and logged to `console.error` without affecting the user.

Audit failures must never degrade the user experience or return a 500 to the client. The `logAudit()` helper catches all exceptions internally.

### Structural decisions

**Dual-write over DB-only or Datadog-only**: DB-only means building a custom query UI to get any observability value. Datadog-only means 1-day free-tier retention with no SQL access for forensics. The dual-write pattern costs one extra `fetch` call per event inside `after()` — negligible overhead, and Datadog delivery is explicitly best-effort.

**Schema design**: `outcome` is a narrow `varchar(10)` with three values (`success`, `denied`, `error`) rather than a boolean or enum. This is intentional — a denied outcome (auth failure, rate limit) is distinct from an error (unexpected exception) and enables targeted alerting on access control failures without filtering noise.

**Indexes on `userId`, `action`, and `timestamp`**: The most common forensic queries filter by user (who did what), action type (all verdict events), or time range. Indexes on all three avoid full table scans as the table grows.

## Consequences

**Positive**
- Full audit trail for every security-relevant action; any access control failure or data deletion is recorded with timestamp, user, and IP.
- Datadog dashboards can surface anomalies — a spike in `outcome:denied` events, an unusual number of verdict submissions, or bulk deletions — without writing SQL.
- Strong portfolio signal: demonstrates end-to-end thinking across durable storage, serverless log shipping, SIEM integration, and non-blocking system design.
- DB retention is permanent and free on Neon's free tier; audit history is not subject to Datadog's 1-day free-tier retention limit.
- Zero added latency to user-facing requests — `after()` ensures audit writes happen entirely after the response is delivered.

**Negative / accepted tradeoffs**
- Datadog free tier retains logs for only 1 day. For incident investigation beyond that window, the Postgres table is the only source of truth. Upgrading to a paid Datadog plan (or self-hosting Elastic Stack) would extend this — deferred until the project needs production-grade compliance.
- `DD_API_KEY` must be set in Vercel environment variables. Without it, Datadog forwarding silently skips (the `sendToDatadog` function returns early). DB writes still occur regardless. This is documented in `.env.example`.
- `after()` is a Next.js 15 feature tied to the Vercel runtime. A deployment target change (self-hosted Next.js, serverless containers) would require replacing `after()` with a queue or background worker. Accepted — the stack is Vercel-locked by design (ADR 0001).
- Audit writes are best-effort with no retry. If a DB insert fails (e.g., Neon cold-start timeout), the failure is logged to `console.error` but the event is lost. A production compliance system would use a write-ahead log or message queue (e.g., Upstash QStash) with at-least-once delivery semantics. Deferred — this is a portfolio project, not a regulated system.
- No Datadog alerting monitors are configured yet. The data arrives in Datadog but anomaly detection requires creating monitor rules manually in the Datadog UI. Adding threshold-based alerts (e.g., more than 10 `denied` outcomes in 5 minutes) is a follow-up task.
