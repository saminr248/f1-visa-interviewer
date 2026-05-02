# ADR 0007: Forced Login with Public Landing Page

- **Status:** Accepted
- **Date:** 2026-05-01
- **Deciders:** Samin
- **Supersedes:** [ADR 0004 — Authentication via Clerk, Guest-First](0004-auth-clerk-guest-first.md)

## Context

ADR 0004 adopted a guest-first auth model: anonymous users could take an interview without signing in, with registration offered as an upsell. That decision was made before the app was wired to real LLM providers and before security depth became a portfolio focus.

Two factors changed the calculus:

1. **Security posture.** Guest-first means every anonymous request can trigger an LLM call. With no identity gate, rate limiting and abuse prevention become much harder — you're defending against anonymous IP ranges rather than authenticated users. Since security engineering is a primary portfolio target, locking down the entry point is the right architectural signal to send.

2. **Model access control.** Forced login creates a clean per-user identity from the first request. This makes it straightforward to apply user-level entitlements (e.g., message quotas, model tier selection) from day one, rather than retrofitting them onto anonymous sessions later.

The concern from ADR 0004 — "forcing signup before the user understands the value would tank conversion" — is addressed by a dedicated public landing page that explains the product before the auth gate.

## Decision

**Replace guest-first with forced login.** Every route except `/`, `/sign-in`, and `/sign-up` requires an authenticated Clerk session. Anonymous interview sessions are removed.

**Add a public landing page at `/`.** The root route is now a marketing/explainer page (hero copy, three feature cards, Sign Up / Sign In CTAs). Authenticated users visiting `/` are redirected immediately to `/dashboard`. This preserves discoverability without anonymous LLM access.

Implementation:
- `middleware.ts` — `createRouteMatcher` marks `/`, `/sign-in(.*)`, `/sign-up(.*)` as public; all other routes call `auth.protect()`
- `app/(landing)/page.tsx` — public landing page with server-side auth check; redirects signed-in users to `/dashboard`
- `app/(chat)/dashboard/page.tsx` — protected app entry point; calls `startInterview()` on load
- `lib/auth.ts` — `getUser()` helper used by all API routes and server actions; returns `null` for unauthenticated requests (which can't occur in practice given middleware)
- Clerk's `<SignIn />` and `<SignUp />` components at their respective routes, wrapped in `<Suspense>` (required by Next.js 16 for components that access request headers at render time)

## Consequences

**Positive**
- Clean per-user identity from the first LLM call. Rate limiting, audit logging, and entitlement checks all have a stable anchor.
- Eliminates anonymous abuse surface — no unauthenticated path to LLM spend.
- Public landing page preserves conversion opportunity; users understand the product before signing up.
- Simpler data model — no nullable `userId` on sessions, no anonymous → linked account upgrade logic.
- Aligns with security-engineering portfolio goals: forced auth is a deliberate, defensible architectural choice, not an afterthought.

**Negative / accepted tradeoffs**
- Recruiters and beta testers cannot try the product without creating an account. Partially mitigated by clear landing page copy and a low-friction Clerk sign-up (Google OAuth in one click).
- Slightly higher signup friction than the original guest-first design. Accepted given the security and entitlement benefits.
- Clerk vendor lock-in remains (same as ADR 0004). No change to that tradeoff.
