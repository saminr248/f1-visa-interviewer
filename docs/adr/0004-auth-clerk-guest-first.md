# ADR 0004: Authentication via Clerk, Guest-First

- **Status:** Superseded by [ADR 0007](0007-forced-login-landing-page.md)
- **Date:** 2026-04-26
- **Deciders:** Samin
- **Supersedes:** template's `next-auth` setup

## Context

The Vercel chat template ships with `next-auth` configured for credentials and OAuth. For this project two needs override the template's defaults:

1. **Guest-first.** A first-time visitor should be able to start a mock interview without creating an account. Forcing signup before the user understands the value would tank conversion. The schema already supports this — `InterviewSession.userId` is nullable.
2. **Production-grade auth UX without writing it.** Solo timeline; rebuilding password reset, email verification, OAuth flows, MFA, session revocation, etc. is a months-long distraction from the actual product.

Options considered:
- **Stay with `next-auth`.** Free, flexible, but the template's setup is minimal — would need significant work for password reset, MFA, account management UI. Time better spent elsewhere.
- **Auth.js (next-auth v5) self-hosted.** Same problems, just renamed.
- **Supabase Auth.** Solid, but pulling in Supabase only for auth duplicates Neon's role and adds vendor surface.
- **AWS Cognito.** Powerful, miserable DX, no realistic guest-first story without custom code.
- **Auth0.** Enterprise-standard, well-known. Considered seriously; rejected on DX (React SDK requires more manual wiring than Clerk), free tier (7.5k MAU vs Clerk's 10k, with more restrictions), and target-audience fit (enterprise shops use Auth0; modern-stack shops use Clerk).
- **Clerk.** Drop-in components, supports anonymous → linked-account upgrade, generous free tier, well-documented Next.js integration.

## Decision

Use **Clerk** for authentication. Preserve the **guest-first** pattern from the existing schema:

- Anonymous visitors get a session row with `userId = null`. They can complete an interview and see a verdict.
- Sign-in is presented as an upsell ("save your interview history") rather than a gate.
- After sign-in, anonymous sessions in the current browser context are linked to the new user record.
- Cost-control escape hatch: if LLM spend gets uncomfortable, flipping to login-required is one middleware change. Keeping anon costs flexibility cheap to preserve now and cheap to remove later.

Implementation lands in **Phase 3 (Clerk integration)**, after the working product is live and after the real domain is configured (Clerk's production instance is bound to a specific domain).

## Consequences

**Positive**
- Anonymous-friendly demo flow. Recruiters and beta testers can try it instantly.
- Auth-related work shrinks from "build it" to "wire it." Frees time for the differentiating Phase 2 and Phase 3 deliverables.
- Clerk's vendor security review writeup itself becomes a Phase 3 portfolio artifact.

**Negative / accepted tradeoffs**
- Vendor lock-in to Clerk. Migrating away later means a real auth project. Acceptable.
- Clerk free tier has a monthly active user cap. Not a concern at portfolio scale; revisit if the app gets real traction.
- Anonymous sessions create abuse surface (unlimited interviews per IP). Mitigated by Phase 3 (rate limiting and audit logging), not by forcing login.
