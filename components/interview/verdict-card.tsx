import { CheckCircle2, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { RUBRIC_DIMENSIONS } from "@/lib/ai/rubric";
import type { SubmitVerdictResult } from "@/lib/ai/tools/submit-verdict";
import { cn } from "@/lib/utils";

const CONFIDENCE_LABEL: Record<SubmitVerdictResult["confidence"], string> = {
  high: "High confidence",
  medium: "Medium confidence",
  low: "Low confidence",
};

export function VerdictCard({ verdict }: { verdict: SubmitVerdictResult }) {
  const isApprove = verdict.decision === "approve";
  const Icon = isApprove ? CheckCircle2 : XCircle;
  const accent = isApprove
    ? "border-emerald-500/30 bg-emerald-500/5"
    : "border-rose-500/30 bg-rose-500/5";
  const iconColor = isApprove ? "text-emerald-500" : "text-rose-500";

  return (
    <div className={cn("rounded-xl border p-5", accent)}>
      <header className="flex items-start gap-3">
        <Icon className={cn("mt-0.5 h-6 w-6 shrink-0", iconColor)} />
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold">
              {isApprove ? "Visa approved" : "Visa refused"}
            </h3>
            <Badge variant="secondary">
              {CONFIDENCE_LABEL[verdict.confidence]}
            </Badge>
            {verdict.isEarlyTermination ? (
              <Badge variant="outline">Early termination · 214(b)</Badge>
            ) : null}
            <Badge variant="outline">Score {verdict.normalizedScore}/100</Badge>
          </div>
        </div>
      </header>

      <Section title="Why">
        <ul className="space-y-1.5 text-sm">
          {verdict.reasons.map((r) => (
            <li className="flex gap-2" key={r}>
              <span className="text-muted-foreground">—</span>
              <span>{r}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="What to work on before reapplying">
        <ul className="space-y-1.5 text-sm">
          {verdict.suggestions.map((s) => (
            <li className="flex gap-2" key={s}>
              <span className="text-muted-foreground">→</span>
              <span>{s}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Rubric breakdown">
        <ul className="space-y-1.5 text-sm">
          {RUBRIC_DIMENSIONS.map((dim) => {
            const score = verdict.scores[dim.key];
            return (
              <li
                className="flex items-center justify-between gap-3"
                key={dim.key}
              >
                <span className="text-muted-foreground">
                  {dim.name}
                  <span className="ml-1.5 text-xs">(weight {dim.weight})</span>
                </span>
                <span className="font-mono tabular-nums">
                  {score === undefined ? "—" : `${score}/5`}
                </span>
              </li>
            );
          })}
        </ul>
      </Section>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <Separator className="my-4" />
      <h4 className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
        {title}
      </h4>
      {children}
    </>
  );
}
