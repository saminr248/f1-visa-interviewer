# Architecture Decision Records

Short documents capturing significant decisions: the context, options considered, what was chosen, and why. Format follows the [Michael Nygard convention](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions).

## Index

- [0001 — Tech Stack Selection](0001-tech-stack.md)
- [0002 — AWS Infrastructure Deprioritized](0002-aws-migration-deprioritized.md)
- [0003 — Rubric Design: 4 Weighted Dimensions](0003-rubric-design.md)
- [0004 — Authentication via Clerk, Guest-First](0004-auth-clerk-guest-first.md)
- [0005 — LLM Access via Vercel AI Gateway](0005-llm-via-vercel-ai-gateway.md)
- [0006 — Fine-Tuning Deferred Until Post-Eval](0006-fine-tuning-deferred.md)
- [0007 — Forced Login with Public Landing Page](0007-forced-login-landing-page.md) *(supersedes 0004)*
- [0008 — User Identifier, Verification & SSO Strategy](0008-identifier-verification-sso.md)
- [0009 — Password Policy](0009-password-policy.md)
- [0010 — Account Protection Controls](0010-account-protection-controls.md)
- [0011 — Security Response Headers](0011-security-headers.md)
- [0012 — CI/CD Security Pipeline](0012-ci-cd-security-pipeline.md)
- [0013 — Audit Logging System with Datadog SIEM](0013-audit-logging-datadog-siem.md)

## Conventions

- Filename: `NNNN-kebab-case-title.md`, numbered sequentially.
- One decision per file.
- Status is one of: Proposed, Accepted, Deprecated, Superseded.
- When a later ADR overrides an earlier one, mark the earlier one Superseded and link both ways.
- Keep ADRs immutable once Accepted. New context → new ADR.
