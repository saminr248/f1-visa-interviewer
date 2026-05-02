# ADR 0005: LLM Access via Vercel AI Gateway

- **Status:** Accepted
- **Date:** 2026-04-30
- **Deciders:** Samin

## Context

The app makes LLM calls on every interview turn and (in Phase 2) for every eval-set run. Two orthogonal questions:

1. *Which provider(s)?* — OpenAI today, but Phase 2 explicitly calls for multi-model comparison (OpenAI vs. Anthropic vs. others) on the same eval set. Whatever access pattern we pick must make swapping providers cheap.
2. *How does the app authenticate to providers?* — Direct API keys, or a proxy?

The Vercel chat template is pre-wired for **AI Gateway** — a Vercel-hosted proxy that fronts multiple LLM providers behind a single credential. It's effectively zero work to enable. Direct provider keys are also straightforward but require code-level changes to swap providers.

## Decision

Use **Vercel AI Gateway** for all LLM traffic. Single credential, multi-provider, swap models by changing a string.

Fine-tuning, when/if it happens, will be done **out-of-band on the OpenAI platform** (using a separate direct OpenAI key for the training job only). The resulting `ft:...` model ID can still be invoked through Gateway for inference, so this decision does not foreclose fine-tuning. (See ADR 0006 for the eval and training-data policy.)

## Considered alternatives

- **Direct OpenAI key only.** Cheapest by ~5%, but locks the project to one provider for inference. Multi-model comparison in Phase 2 would require juggling 3+ SDK clients, 3+ keys, 3+ billing setups. Rejected.
- **Direct keys per provider, abstracted via the AI SDK.** The AI SDK already abstracts the *code shape*, so swapping providers is a few imports. But the *operational* swap (new account, new key, new env var, new billing relationship) still has to happen for each provider. Rejected for the same reason.
- **OpenRouter / similar third-party gateway.** Comparable to AI Gateway in concept, but adds another vendor unrelated to the rest of the stack. Rejected.

## Consequences

**Positive**
- One credential, every provider. Phase 2 multi-model comparison becomes a string change instead of a weekend of plumbing.
- Free observability dashboard (token counts, latency, cost per request). Partially preempts Phase 4 observability work that would otherwise be hand-rolled.
- Caching, automatic retries, and spend caps come for free.
- One key to rotate and audit instead of N. Smaller secrets footprint — relevant to the security-engineering story in Phase 3.
- Vercel deployments authenticate to Gateway via OIDC automatically when AI Gateway is enabled on the project; no `AI_GATEWAY_API_KEY` env var needs managing in production.

**Negative / accepted tradeoffs**
- ~5% markup over direct provider rates. Negligible at portfolio scale; revisit if monthly LLM spend ever crosses a threshold that makes the math matter.
- Vendor lock-in to Vercel for the inference path. Mitigated: the AI SDK abstraction means swapping back to direct providers is mechanical (~30 min) if needed.
- Fine-tuning cannot happen *through* Gateway — training jobs require a direct OpenAI account. Accepted: training is out-of-band, inference of the resulting model can route back through Gateway.
