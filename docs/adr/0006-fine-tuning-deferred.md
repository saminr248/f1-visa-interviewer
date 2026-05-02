# ADR 0006: Fine-Tuning Deferred Until Post-Eval

- **Status:** Accepted
- **Date:** 2026-04-28
- **Deciders:** Samin

## Context

The project has access to 100+ real F-1 interview transcripts with known visa outcomes (approved / denied). This is unusually good training data for a portfolio project — it's real, labeled, and domain-specific. The temptation to fine-tune immediately is understandable.

Fine-tuning costs at this scale are negligible: ~$5–20 for GPT-4o, under $1 for GPT-4o-mini. Cost is not the constraint.

## Decision

Defer fine-tuning until Phase 2 eval harness reveals specific, measurable failure modes. Do not fine-tune before evals.

The sequence:
1. **Phase 1:** prompting + rubric establishes the baseline behavior.
2. **Phase 2:** eval harness runs 100+ known-outcome transcripts through the model, scores verdicts against ground truth, identifies where and how the model fails.
3. **Post-Phase 2:** fine-tune only on the failure modes evals surface — not blindly on all transcripts.

When fine-tuning is ready:
- Format transcripts as JSONL per OpenAI's fine-tuning spec.
- Upload and train via a direct OpenAI API key (out-of-band from Vercel AI Gateway — training jobs bypass the proxy).
- The resulting `ft:gpt-4o-...` model ID can be invoked through Gateway for inference, keeping the rest of the stack unchanged. (See ADR 0005.)

## Why defer

Fine-tuning before evals is optimizing blind. Without knowing where the model fails, there is no principled way to construct training examples that fix the right problems. The 100 transcripts also serve double duty as the eval ground-truth set — the same data that would train the model is also the data that measures it. Running evals first extracts maximum signal from that asset before consuming it as training data.

The bottleneck is not compute or cost — it is data formatting (JSONL) and understanding which failure modes to target. Evals answer the second question; formatting follows naturally once the target is known.

## Consequences

**Positive**
- Faster Phase 1 — no data-formatting sprint before the product is working.
- Evals in Phase 2 become a principled gate: fine-tune only when evals show a specific, repeatable failure that prompting cannot fix.
- 100+ transcripts serve as both the eval ground-truth set and the eventual training set — same asset, sequential use.

**Negative / accepted tradeoffs**
- The baseline model (prompted, not fine-tuned) may produce lower-quality verdicts in Phase 1. Accepted — quality improves in Phase 2 through evals and iteration; fine-tuning is the last resort, not the first.
