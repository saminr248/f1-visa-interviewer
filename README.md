# Visa Interviewer

A production-grade AI application that simulates F-1 student visa interviews. Users fill in their applicant profile and face a GPT-4o-powered consular officer that asks real questions, scores responses against a weighted rubric, and delivers an approve/deny verdict with actionable feedback.

**Live:** [visainterviewer.com](https://www.visainterviewer.com/) · **Stack:** Next.js 16 · Clerk · Neon Postgres · Upstash Redis · OpenAI · Datadog

---

## Why This Project Exists

Built as a security engineering portfolio piece. The application handles sensitive PII (immigration status, funding details, university information) and interfaces with an LLM — a threat surface that requires layered defenses. Every security decision is documented with tradeoffs.

---

## Security Architecture

### Threat Modeling

A full STRIDE threat model decomposes the application into trust boundaries, entry points, and assets, then enumerates 21 threats with risk ratings and mitigation plans.

**[docs/threat-model.md](docs/threat-model.md)** — includes data flow diagrams, threat trees, and a risk assessment matrix.

#### System Data Flow with Trust Zones

```mermaid
flowchart LR
    subgraph ClientZone["Client Trust Zone"]
        Browser["Browser"]
    end

    subgraph EdgeZone["Vercel Edge"]
        Middleware["Clerk Middleware<br/>(JWT validation)"]
    end

    subgraph AppZone["Application Zone"]
        API["Next.js API Routes"]
        Actions["Server Actions<br/>(Intake Form)"]
        AIModule["AI Module<br/>(prompts + tools)"]
    end

    subgraph DataZone["Data Zone"]
        Postgres["Neon PostgreSQL<br/>(Users, Chats, Messages,<br/>InterviewSessions)"]
        Redis["Upstash Redis<br/>(Rate limits)"]
    end

    subgraph ExternalZone["External Services"]
        OpenAI["OpenAI API<br/>(GPT-4o)"]
        ClerkSvc["Clerk Auth<br/>Service"]
    end

    Browser -->|"HTTPS requests<br/>(JWT cookie)"| Middleware
    Middleware -->|"Validated request<br/>(userId injected)"| API
    Browser -->|"Form submission"| Actions
    Actions -->|"Applicant PII (JSON)"| Postgres
    API -->|"User message +<br/>system prompt + PII"| AIModule
    AIModule -->|"Full prompt<br/>(contains applicant PII)"| OpenAI
    OpenAI -->|"Streamed response +<br/>tool calls"| AIModule
    AIModule -->|"Verdict + scores"| Postgres
    API -->|"CRUD queries<br/>(parameterized)"| Postgres
    API -->|"Rate limit check<br/>(IP key)"| Redis
    Browser <-->|"OAuth flow"| ClerkSvc
    Middleware <-->|"Session validation"| ClerkSvc
```

#### Interview Flow — PII Trust Boundary Crossings

```mermaid
flowchart TD
    A["User fills intake form<br/>(fullName, country, university,<br/>funding, petition status)"] -->|"Server Action"| B["Persist to InterviewSession<br/>(applicantContext JSON)"]
    B --> C["User sends first chat message"]
    C --> D["POST /api/chat"]
    D --> E["Rate limit check<br/>(IP + User)"]
    E -->|"Pass"| F["Build system prompt:<br/>interviewer persona +<br/>applicant PII from DB"]
    F --> G["Send to OpenAI<br/>(system + user messages)"]
    G --> H["Stream AI response<br/>to browser"]
    H --> I{"AI calls<br/>submitVerdict?"}
    I -->|"Yes"| J["Persist verdict, scores,<br/>reasons to InterviewSession"]
    J --> K["Return tool result<br/>to AI"]
    K --> L["AI outputs closing line"]
    I -->|"No"| M["Continue interview<br/>(next user message)"]
    M --> D

    style F fill:#ff9999
    style G fill:#ff9999
```

> Red-highlighted nodes (F, G) mark where applicant PII crosses from our database to the OpenAI external service — the primary trust boundary crossing documented in threat I-1.

#### Risk Assessment (Top Threats)

| Threat | L | I | Score | Status |
|--------|---|---|-------|--------|
| Direct prompt injection via chat | 4 | 4 | **16 High** | Mitigating |
| Indirect injection via intake fields | 4 | 4 | **16 High** | Mitigating |
| PII transmitted to OpenAI | 5 | 3 | **15 High** | Accepted (vendor DPA) |
| Verdict manipulation (if injection succeeds) | 3 | 4 | **12 Medium** | Deterministic scoring |
| Rate limit bypass (Redis down) | 3 | 4 | **12 Medium** | DB fallback |
| OpenAI cost exhaustion | 3 | 3 | **9 Medium** | Rate-limited |
| No audit trail | 5 | 2 | **10 Medium** | **Resolved** (ADR 0013) |

Key findings addressed:
- **Prompt injection (High risk)** — direct injection via chat and indirect injection via intake form fields that are interpolated into the system prompt
- **PII exposure to LLM provider (High risk)** — applicant data crosses trust boundary to OpenAI on every request
- **Rate limit bypass (Medium risk)** — graceful degradation when Redis is unavailable means zero protection during outages

### Defense Layers Implemented

| Layer | Implementation | Threat Addressed |
|-------|---------------|-----------------|
| **Authentication** | Clerk with forced login, session validation at edge via middleware | Spoofing (S-1) |
| **Authorization** | Ownership checks on all mutations (`chat.userId === appUser.id`), UUID v4 prevents enumeration | Tampering (T-5), Elevation of Privilege (E-1) |
| **Rate Limiting** | Dual-layer: IP-based (Upstash Redis, 10/hr) + user-based (DB query, 100 messages/hr) | Denial of Service (D-1, D-2) |
| **Security Headers** | CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy — 10 headers total | Information Disclosure (I-4) |
| **Audit Logging** | Append-only Postgres table + Datadog SIEM forwarding. Captures: auth failures, access denials, verdict submissions, deletions | Repudiation (R-1, R-2) |
| **CI/CD Security Pipeline** | Semgrep SAST, gitleaks secret scanning, dependency audit, type-checking — all gate PRs to `main` | Supply chain, code-level vulnerabilities |
| **Bot Detection** | `botid` integration on the chat endpoint | Automated abuse (S-3) |
| **Input Validation** | Zod schemas on all API inputs, message length cap (2000 chars) | Tampering (T-1, T-3) |
| **Error Handling** | Custom `ChatbotError` class controls what surfaces to clients; generic messages for unhandled exceptions | Information Disclosure (I-6) |
| **Observability** | Datadog RUM (client), OpenTelemetry (server), structured audit logs | Incident response |

### Tradeoffs Documented

| Decision | Tradeoff | ADR |
|----------|----------|-----|
| PII sent to OpenAI unredacted | Required for realistic interview simulation; accepted vendor risk via DPA | [Threat Model §3.4](docs/threat-model.md#34-residual-risk) |
| Rate limiter fails open | Availability over security during Redis outages; DB-level backup still applies | [ADR 0012](docs/adr/0012-ci-cd-security-pipeline.md) |
| No field-level encryption at rest | Neon provides disk encryption; app-level encryption deferred to Priority 2 | [Threat Model §3.3](docs/threat-model.md#33-mitigation-plan) |
| Clerk as sole identity provider | Single point of failure for auth; accepted because Clerk's security posture (SOC 2 Type II) exceeds what we'd build in-house | [ADR 0004](docs/adr/0004-auth-clerk-guest-first.md) |
| `pnpm audit` gates on critical only | High-severity findings are in transitive deps with no fix path; documented and tracked | [ADR 0012](docs/adr/0012-ci-cd-security-pipeline.md) |

---

## Architecture Decision Records

All significant decisions are documented as ADRs following the [Michael Nygard convention](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions). Full index: **[docs/adr/](docs/adr/README.md)**

Highlights:
- [0003 — Rubric Design](docs/adr/0003-rubric-design.md) — 4 weighted dimensions with deterministic score-to-decision logic
- [0008 — Identifier Verification & SSO](docs/adr/0008-identifier-verification-sso.md) — email verification, OAuth providers, SSO strategy
- [0009 — Password Policy](docs/adr/0009-password-policy.md) — NIST 800-63B compliant
- [0011 — Security Headers](docs/adr/0011-security-headers.md) — CSP, HSTS, anti-clickjacking
- [0012 — CI/CD Security Pipeline](docs/adr/0012-ci-cd-security-pipeline.md) — shift-left with Semgrep, gitleaks, dependency audit
- [0013 — Audit Logging + Datadog SIEM](docs/adr/0013-audit-logging-datadog-siem.md) — dual-write audit system

---

## How It Works

```
User signs in → fills applicant intake form (PII) →
form data embedded into AI system prompt →
user chats with AI consular officer (4-6 questions) →
AI calls submitVerdict tool with rubric scores →
deterministic decision engine computes approve/deny →
verdict card displayed with scores, reasons, suggestions
```

The AI never directly decides the outcome. It scores dimensions (Academic Purpose, Financial Capacity, Home Ties, Credibility), and the verdict is computed deterministically from those scores. This separates the model's judgment from the final decision, making the system auditable.

---

## Running Locally

```bash
pnpm install
cp .env.example .env.local   # fill in Clerk, OpenAI, Neon, Upstash keys
pnpm db:migrate
pnpm dev
```

Requires: Node 22+, pnpm 10+

---

## Project Structure

```
app/
  (landing)/        Landing page (public)
  (chat)/           Authenticated chat interface + API routes
  sign-in/, sign-up/  Clerk auth pages
components/
  ai-elements/      Reusable AI UI primitives
  chat/             Chat-specific components
  interview/        Intake form, verdict card
  ui/               shadcn/ui base components
lib/
  ai/               Models, prompts, rubric, tools, providers
  db/               Schema, queries, migrations (Drizzle + Neon)
  audit.ts          Audit logging (Postgres + Datadog)
  ratelimit.ts      IP-based rate limiting (Upstash Redis)
  auth.ts           Clerk → app user resolution
  errors.ts         Typed error handling
docs/
  threat-model.md   STRIDE threat model (OWASP process)
  adr/              Architecture Decision Records
.github/
  workflows/        CI/CD security pipeline
  dependabot.yml    Automated dependency updates
```
