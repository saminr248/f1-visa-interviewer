# ADR 0003: Rubric Design — 4 Weighted Dimensions + Early Termination

- **Status:** Accepted
- **Date:** 2026-04-28
- **Deciders:** Samin

## Context

The visa officer LLM needs to produce a verdict (approve / 221g / reject) that is consistent, defensible, and grounded in how real F-1 denials actually happen — not a vibes-based call that varies unpredictably between runs. This requires a structured rubric the model is instructed to score against, and a deterministic mapping from scores to verdicts.

The rubric also serves as the backbone of the Phase 2 eval harness: 100+ real F-1 interview transcripts with known outcomes (approved/denied) will be run through the rubric to measure model accuracy. The rubric design therefore affects both the prompt and the eval pipeline.

## Decision

Four weighted dimensions. Weights sum to 100.

| Dimension | Weight | Why |
|---|---|---|
| Academic Purpose | 30 | Officer must believe the applicant genuinely intends to study, is academically prepared, and has a plausible reason for this specific program at this specific institution. |
| Financial Capacity | 30 | Full-program funding must be credibly established — sponsor identity, income source, and alignment with the I-20 cost figures. Vague answers here are a common real-world denial reason. |
| Home Country Ties & Post-Grad Plans | **35** | Highest weight. See rationale below. |
| Credibility | 5 | Consistency of answers across the interview; ability to speak to one's own application without scripted phrasing; no material contradictions. Treated as a modifier — it can sink an otherwise borderline case. |

**Early-termination rule:** if both trigger dimensions (Financial Capacity and Home Country Ties) score ≤ 2 individually, the verdict is immediate reject regardless of other scores. These are the two dimensions that most often drive real denials; a catastrophic score on both cannot be rescued by strong academics or credibility.

**Implementation:** `lib/ai/rubric.ts` exports the dimension constants, `scoreToVerdict()`, and `VERDICT_THRESHOLDS`. The prompt template (`lib/ai/prompts.ts`) reads directly from this file — rubric changes propagate automatically to the prompt without manual editing.

## Why Home Country Ties is weighted highest

INA §214(b) establishes a presumption of immigrant intent: every applicant is presumed to intend to immigrate until proven otherwise. The applicant's burden is to affirmatively demonstrate ties to their home country and a credible plan to return after completing their studies.

Inability to demonstrate those ties — or an unconvincing post-graduation story — is the single most common cause of real F-1 denials. Weight 35 reflects that legal and empirical reality.

## Alternatives considered

- **Equal weights (25 each):** Simpler, but ignores the legal priority structure of 214(b) and real officer priorities. A strong-academics / weak-ties applicant would score misleadingly well. Rejected.
- **Six-category rubric from initial prompt design** (ties to home country, financial capacity, academic preparedness, program rationale, post-graduation intent, consistency/credibility): Kept as the conceptual framework the officer uses to *ask questions*. Collapsed to 4 scored dimensions for machine evaluation — Program Rationale folds into Academic Purpose; Consistency/Credibility becomes the low-weight modifier.
- **Per-question scoring:** Score each exchange rather than each dimension at the end. More granular but requires the model to score mid-interview, which interferes with natural conversation flow. Deferred; may revisit in Phase 2 if eval results show calibration issues.

## Consequences

**Positive**
- One-file change to tune the rubric; prompt and Zod schema stay in sync automatically.
- Eval harness (Phase 2) uses the same constants to score model output against ground-truth outcomes — consistent measurement.
- The 35/30/30/5 weight distribution gives interviewers a clear sense of what matters most, which informs how the model probes.

**Negative / accepted tradeoffs**
- Weights are informed judgments, not empirically derived. Phase 2 evals will reveal if they're miscalibrated; rubric is expected to iterate.
- Early-termination rule means some edge cases (financially weak but strongly-tied applicants) are rejected immediately. Accepted as reflecting real officer behavior under time pressure.
