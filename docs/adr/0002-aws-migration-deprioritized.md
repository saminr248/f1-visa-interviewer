# ADR 0002: AWS Infrastructure Deprioritized

- **Status:** Accepted
- **Date:** 2026-04-26
- **Deciders:** Samin

## Context

Early in planning, the goal was to run as much of the stack on AWS as possible — Amplify for hosting, RDS for Postgres, ElastiCache for Redis, Cognito for auth, Bedrock for LLM inference. The motivation was the developer's AWS SAA background and a stated desire to deepen cloud skills.

As the career target sharpened, this plan was reconsidered. The target roles — AI Engineer, Solutions Engineer, Customer/Sales Engineering, Security Engineer at modern-stack tech shops — value AI engineering depth and security patterns, not AWS infrastructure breadth. AWS SAA certification already demonstrates cloud knowledge on the resume. Building deep AWS infra for a portfolio project would consume weeks of yak-shaving (IAM, VPC, security groups, ECS task definitions) before a single interview question can be answered.

## Decision

Deprioritize AWS infra broadly. Keep only two targeted AWS services where they add genuine signal:

- **AWS Secrets Manager** — secrets rotation and management is a real Security Engineer artifact; cheap to set up, high learning value per hour spent.
- **S3** — TBD; still under consideration for file storage.

Everything else uses the Vercel-native or best-available managed service: Neon (Postgres), Upstash (Redis), Vercel hosting.

## Alternatives considered

- **Full AWS from day one** — Amplify, RDS, ElastiCache, Cognito, Bedrock. Rejected: too much infra plumbing before a working product; Cognito DX is poor; ElastiCache is VPC-only and unreachable from Vercel without Enterprise-tier networking; none of these directly signal the target roles.
- **Staged AWS migration** — start Vercel-native, swap services to AWS one at a time. Seriously considered; dropped when the career-target reframe clarified that the learning budget is better spent on AI engineering depth (Phase 2) and security engineering depth (Phase 3).

## Consequences

**Positive**
- Faster path to a working product — no VPC, IAM role, or task-definition detours.
- Learning budget concentrated in Phase 2 (evals, multi-model comparison, observability) and Phase 3 (threat modeling, prompt injection defense, audit logs, rate limiting) — the actual differentiators for target roles.
- Vercel-native stack is what modern-stack employers recognize; no explaining why you used Amplify instead of Vercel.

**Negative / accepted tradeoffs**
- AWS infra skills demonstrated narrowly (Secrets Manager, possibly S3). If targeting AWS-shop enterprise roles later, a separate AWS-specific project would be needed.
- ElastiCache not used; Upstash Redis is the substitute. Upstash is the standard choice for serverless/Vercel apps — not a downgrade, but not ElastiCache.
