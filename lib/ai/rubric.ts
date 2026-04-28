/**
 * F-1 student visa interview rubric.
 *
 * Single source of truth for:
 *   - the dimensions an applicant is scored on
 *   - the weight of each dimension
 *   - the descriptors for each 1-5 score level (used in the LLM prompt)
 *   - the early-termination rule (mirrors real consular behavior)
 *   - the score-to-verdict thresholds
 *
 * Why a single file: the interviewer prompt, the submit-verdict tool, and the
 * verdict UI all need to agree on these. Any change here propagates everywhere
 * automatically.
 */

export const RUBRIC_DIMENSIONS = [
  {
    key: "academicPurpose",
    name: "Academic Purpose",
    weight: 30,
    description:
      "Why this specific program/university. Personal connection to the applicant's background vs. generic prestige.",
    levels: {
      1: "Cannot articulate any reason beyond ranking or generic prestige.",
      2: "Vague reasons that could apply to any school (good professors, good location).",
      3: "Mentions specific program features but no personal connection to applicant's background.",
      4: "Clear specific reasons tied to applicant's prior coursework or stated career interests.",
      5: "Compelling, personalized rationale linking specific faculty/courses/labs to specific applicant goals.",
    },
  },
  {
    key: "financialCapacity",
    name: "Financial Capacity",
    weight: 30,
    description:
      "Sponsor identified, funds sufficient for the full cost of attendance, and applicant volunteers a complete picture without prodding.",
    levels: {
      1: "Cannot identify funding source, or claims unrealistic self-funding with no liquid evidence.",
      2: "Identifies sponsor but missing key info (income, savings, relationship); needs heavy prodding.",
      3: "Provides sponsor and basic numbers but answer is incomplete or inconsistent with I-20 cost estimate.",
      4: "Volunteers a coherent picture (sponsor, income, savings, how COA is covered) with minimal prodding.",
      5: "Proactively presents complete financial picture: sponsor relationship, income, liquid savings, document trail, and contingency for later years.",
    },
  },
  {
    key: "tiesAndPostGradPlans",
    name: "Home Country Ties & Post-Graduation Plans",
    weight: 35,
    description:
      "The 214(b) test. Concrete reasons the applicant will return home after studies AND a specific plausible career path in the home country that the US degree enables.",
    levels: {
      1: "States or implies intent to remain in US; no return plan; no home-country ties mentioned.",
      2: "Says 'I'll go back' but offers no concrete reason; generic 'I'll find a job at home'.",
      3: "Mentions family or general career intent in home country; lacks specificity.",
      4: "Specific career path in home country that uses the US degree (industry, sector, or company type identified).",
      5: "Concrete verifiable ties (job/business waiting, family obligation, property) AND a specific career plan the US degree directly enables.",
    },
  },
  {
    key: "credibility",
    name: "Credibility & Consistency",
    weight: 5,
    description:
      "Answers do not contradict each other or the I-20/financial docs. Demeanor is confident and natural rather than rehearsed or evasive.",
    levels: {
      1: "Major contradictions with I-20/financials or between answers; visibly rehearsed or evasive.",
      2: "Some inconsistencies; nervousness reads as concealment.",
      3: "Mostly consistent; some answers feel rehearsed but not deceptive.",
      4: "Coherent answers, confident demeanor, minor moments of hesitation.",
      5: "Natural, confident, internally consistent across all probes; volunteers detail rather than withholding.",
    },
  },
] as const;

export type RubricKey = (typeof RUBRIC_DIMENSIONS)[number]["key"];

export type RubricScores = Partial<Record<RubricKey, 1 | 2 | 3 | 4 | 5>>;

/**
 * Early termination rule.
 *
 * In real F-1 interviews, consular officers commonly end the interview before
 * probing post-grad plans if both academic purpose and financial capacity
 * already look weak. We model that here so the interviewer prompt and the
 * verdict logic can both reference the same rule.
 */
export const EARLY_TERMINATION_RULE = {
  triggerKeys: ["academicPurpose", "financialCapacity"] as const,
  maxScoreToTrigger: 2,
  message:
    "If, after probing the trigger dimensions, BOTH have scored at or below the threshold, the interviewer ends the interview early and issues a reject verdict without exploring remaining dimensions.",
} as const;

/**
 * Verdict thresholds, expressed on a normalized 0-100 scale.
 *
 * Raw weighted score is computed as sum(score_i * weight_i), then normalized
 * by the max possible (sum(weights) * 5) and multiplied by 100. This lets us
 * keep the human-readable weights (30/30/35/15 = 110) without forcing them
 * to sum to 100.
 *
 * Thresholds will be re-tuned in Phase 2 once eval data exists.
 */
export const VERDICT_THRESHOLDS = {
  approveHighConfidence: 80,
  approveMediumConfidence: 65,
  rejectLowConfidence: 50,
} as const;

const MAX_RAW_SCORE = RUBRIC_DIMENSIONS.reduce(
  (sum, dim) => sum + dim.weight * 5,
  0
);

export type Verdict = {
  decision: "approve" | "reject";
  confidence: "low" | "medium" | "high";
  normalizedScore: number;
  isEarlyTermination: boolean;
};

export function scoreToVerdict(scores: RubricScores): Verdict {
  const earlyTriggerScores = EARLY_TERMINATION_RULE.triggerKeys.map(
    (k) => scores[k]
  );
  const allTriggersPresent = earlyTriggerScores.every(
    (s): s is 1 | 2 | 3 | 4 | 5 => typeof s === "number"
  );
  const allTriggersBelowThreshold =
    allTriggersPresent &&
    earlyTriggerScores.every(
      (s) => (s ?? 5) <= EARLY_TERMINATION_RULE.maxScoreToTrigger
    );

  if (allTriggersBelowThreshold) {
    return {
      decision: "reject",
      confidence: "high",
      normalizedScore: computeNormalizedScore(scores),
      isEarlyTermination: true,
    };
  }

  const normalized = computeNormalizedScore(scores);

  if (normalized >= VERDICT_THRESHOLDS.approveHighConfidence) {
    return {
      decision: "approve",
      confidence: "high",
      normalizedScore: normalized,
      isEarlyTermination: false,
    };
  }
  if (normalized >= VERDICT_THRESHOLDS.approveMediumConfidence) {
    return {
      decision: "approve",
      confidence: "medium",
      normalizedScore: normalized,
      isEarlyTermination: false,
    };
  }
  if (normalized >= VERDICT_THRESHOLDS.rejectLowConfidence) {
    return {
      decision: "reject",
      confidence: "low",
      normalizedScore: normalized,
      isEarlyTermination: false,
    };
  }
  return {
    decision: "reject",
    confidence: "high",
    normalizedScore: normalized,
    isEarlyTermination: false,
  };
}

function computeNormalizedScore(scores: RubricScores): number {
  const raw = RUBRIC_DIMENSIONS.reduce((sum, dim) => {
    const score = scores[dim.key];
    if (typeof score !== "number") {
      return sum;
    }
    return sum + score * dim.weight;
  }, 0);
  return Math.round((raw / MAX_RAW_SCORE) * 100);
}
