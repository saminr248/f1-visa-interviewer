import { tool, type UIMessageStreamWriter } from "ai";
import { z } from "zod";
import { logAudit } from "@/lib/audit";
import {
  completeInterviewSession,
  getInterviewSessionById,
} from "@/lib/db/queries";
import type { ChatMessage } from "@/lib/types";
import { RUBRIC_DIMENSIONS, scoreToVerdict } from "../rubric";

const scoreEnum = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
]);

const scoresShape = Object.fromEntries(
  RUBRIC_DIMENSIONS.map((dim) => [
    dim.key,
    scoreEnum
      .optional()
      .describe(
        `Score 1-5 for ${dim.name}. Omit if you did not probe this dimension (e.g. early termination).`
      ),
  ])
);

const inputSchema = z.object({
  scores: z
    .object(scoresShape)
    .describe(
      "Score each dimension you probed on a 1-5 scale. Omit dimensions you did not probe."
    ),
  reasons: z
    .array(z.string().min(10))
    .min(2)
    .max(4)
    .describe(
      "2-4 specific reasons that drove your decision, citing what the applicant said. Concise; no fluff."
    ),
  suggestions: z
    .array(z.string().min(10))
    .min(2)
    .max(4)
    .describe(
      "2-4 specific things this applicant should improve before reapplying. Actionable. The applicant sees these AFTER the interview."
    ),
});

type SubmitVerdictProps = {
  sessionId: string;
  dataStream: UIMessageStreamWriter<ChatMessage>;
};

export const submitVerdict = ({ sessionId, dataStream }: SubmitVerdictProps) =>
  tool({
    description:
      "Issue the final verdict for this F-1 interview. Call exactly once when you have decided. You submit only the rubric scores, reasons, and suggestions — the decision and confidence are derived deterministically from the scores.",
    inputSchema,
    execute: async ({ scores, reasons, suggestions }) => {
      const session = await getInterviewSessionById({ id: sessionId });
      if (!session) {
        return { error: "Interview session not found" };
      }
      if (session.status === "completed") {
        return { error: "Verdict already submitted for this session" };
      }

      const verdict = scoreToVerdict(scores);

      await completeInterviewSession({
        id: sessionId,
        decision: verdict.decision,
        confidence: verdict.confidence,
        reasons,
        suggestions,
        rubricScores: scores,
      });

      const result = {
        decision: verdict.decision,
        confidence: verdict.confidence,
        normalizedScore: verdict.normalizedScore,
        isEarlyTermination: verdict.isEarlyTermination,
        scores,
        reasons,
        suggestions,
      };

      logAudit({
        userId: session.userId,
        action: "interview.verdict",
        outcome: "success",
        resource: "interviewSession",
        resourceId: sessionId,
        metadata: { decision: verdict.decision, confidence: verdict.confidence, normalizedScore: verdict.normalizedScore },
      });

      dataStream.write({ type: "data-verdict", data: result, transient: true });

      return result;
    },
  });

export type SubmitVerdictResult = {
  decision: "approve" | "reject";
  confidence: "low" | "medium" | "high";
  normalizedScore: number;
  isEarlyTermination: boolean;
  scores: Record<string, 1 | 2 | 3 | 4 | 5 | undefined>;
  reasons: string[];
  suggestions: string[];
};
