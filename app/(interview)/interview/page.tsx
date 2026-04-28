import { Button } from "@/components/ui/button";
import { startInterview } from "./actions";

export default function InterviewLandingPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">
        F-1 Mock Interview
      </h1>
      <p className="mt-3 text-muted-foreground">
        A serious mock of a US student visa interview. The officer is terse,
        skeptical, and scores you against a real rubric (academic purpose,
        finances, ties to home, credibility). At the end you get a structured
        verdict and concrete suggestions.
      </p>

      <ul className="mt-6 space-y-2 text-sm text-muted-foreground">
        <li>— Real interviews last 90–180 seconds. So does this one.</li>
        <li>— No coaching mid-interview. Suggestions come after.</li>
        <li>— 214(b) early-termination is on. Weak start ends fast.</li>
      </ul>

      <form action={startInterview} className="mt-8">
        <Button size="lg" type="submit">
          Begin interview
        </Button>
      </form>
    </div>
  );
}
