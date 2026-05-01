# ADR 0001: Tech Stack Selection

- **Status:** Accepted
- **Date:** 2026-04-26
- **Deciders:** Samin

## Context

This project is a serious mock F-1 student visa interview tool: applicant fills a pre-interview form, an LLM conducts a skeptical interview against a weighted rubric, and outputs a structured verdict (approve / 221g / reject) plus reasoning.

It also doubles as a portfolio piece targeting AI Engineer, Solutions Engineer, Customer/Sales Engineering, Security Engineer, and Junior SWE roles at modern-stack shops. That dual purpose — real product and demonstrable engineering judgment — drives the stack choice.

Constraints:
- Solo developer, ~5 weeks of part-time effort to ship a working product.
- Beginner-to-intermediate experience level. Prefer managed services over self-hosted infra.
- Must look credible to "modern stack" employers (Vercel-era frontends, serverless backends, hosted Postgres).
- Want to demonstrate AI-engineering specifics (evals, multi-model comparison, observability) by Phase 2.
- An earlier plan to build on raw AWS (EC2, RDS, etc.) was considered for cloud-engineering credibility but ruled out — too much infra yak-shaving for a solo timeline, and the security/observability story can be told inside Vercel + a few targeted AWS pieces in Phase 3.

## Decision

| Layer | Choice | Why |
|---|---|---|
| Hosting / framework | Vercel + Next.js | Zero-config deploys, edge runtime, AI Gateway integration, matches the chat-template starting point. |
| Database | Neon (serverless Postgres) | Branchable Postgres, generous free tier, native Vercel integration. Drizzle ORM is already wired in the template. |
| Region | ap-south-1 (Mumbai) | Primary users are in Bangladesh; DB/compute latency to users matters more than developer proximity (Oregon). Bedrock model availability in ap-south-1 confirmed for future use if needed. |
| Auth | Clerk | Drop-in auth, supports guest-first pattern. (See ADR 0004.) |
| LLM access | Vercel AI Gateway → OpenAI/Anthropic/etc. | One credential, multi-provider, free observability. (See ADR 0005.) |
| Rate limiting / cache | Upstash Redis | Serverless-friendly, gracefully optional in code. Deferred to Phase 3. |
| File storage | S3 (or Vercel Blob) | TBD; not needed until Phase 1.5+. |
| Secrets | AWS Secrets Manager + rotation | Phase 3 deliverable; lets the project surface a non-trivial security-engineer artifact without paying the AWS-everywhere tax. |

## Consequences

**Positive**
- Ship-able in weeks, not months. Most plumbing is one click.
- Strong free / hobby tiers across the board — costs near zero until real users.
- Demonstrates current-industry choices recruiters recognize.

**Negative / accepted tradeoffs**
- Vendor lock-in to Vercel for hosting and Gateway. Acceptable for a portfolio app; portable away if needed.
- AWS skills are demonstrated only narrowly (Secrets Manager + rotation in Phase 3). The project does not double as an AWS-cloud-engineering portfolio piece; that's a separate exercise if needed.
- "Modern managed stack" risks reading as "didn't build the hard parts." Mitigated by going deep on the AI-engineering and security-engineering deliverables in Phases 2 and 3, which are the differentiators.
