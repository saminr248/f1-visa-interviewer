import { auth } from "@clerk/nextjs/server";
import {
  ArrowRightIcon,
  CheckCircle2Icon,
  MessageSquareIcon,
  ShieldCheckIcon,
} from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";

async function AuthGate() {
  const { userId } = await auth();
  if (userId) {
    redirect("/dashboard");
  }
  return null;
}

export default function LandingPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <Suspense>
        <AuthGate />
      </Suspense>
      {/* Nav */}
      <header className="flex items-center justify-between border-b border-border/40 px-6 py-4 md:px-12">
        <div className="flex items-center gap-2">
          <ShieldCheckIcon className="size-6 text-primary" />
          <span className="text-lg font-semibold tracking-tight">
            Visa Interviewer
          </span>
        </div>
        <nav className="flex items-center gap-3">
          <Button asChild size="sm" variant="ghost">
            <Link href="/sign-in">Sign in</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/sign-up">
              Get started
              <ArrowRightIcon data-icon="inline-end" />
            </Link>
          </Button>
        </nav>
      </header>

      {/* Hero */}
      <main className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <div className="mx-auto max-w-2xl space-y-6">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            Ace your F-1 visa interview
          </h1>
          <p className="text-lg text-muted-foreground">
            Practice with an AI consular officer that asks real questions,
            adapts to your profile, and gives you a detailed verdict with
            actionable feedback — so you walk in prepared.
          </p>
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Button asChild size="lg">
              <Link href="/sign-up">
                Start practicing free
                <ArrowRightIcon data-icon="inline-end" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/sign-in">I already have an account</Link>
            </Button>
          </div>
        </div>

        {/* Features */}
        <div className="mx-auto mt-20 grid max-w-3xl gap-8 sm:grid-cols-3">
          <FeatureCard
            description="AI plays a strict consular officer, asking the same questions you'll face at the embassy."
            icon={<MessageSquareIcon className="size-5 text-primary" />}
            title="Realistic mock interview"
          />
          <FeatureCard
            description="Get an Approved, Denied, or 221(g) decision with scores across five evaluation criteria."
            icon={<CheckCircle2Icon className="size-5 text-primary" />}
            title="Rubric-based verdict"
          />
          <FeatureCard
            description="Specific suggestions on what to improve before your real interview day."
            icon={<ShieldCheckIcon className="size-5 text-primary" />}
            title="Personalized feedback"
          />
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/40 px-6 py-6 text-center text-sm text-muted-foreground">
        Visa Interviewer — AI-powered F-1 visa interview prep
      </footer>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-border/40 bg-card p-6 text-center">
      {icon}
      <h3 className="font-semibold">{title}</h3>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  );
}
