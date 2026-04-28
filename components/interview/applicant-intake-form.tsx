"use client";

import { useState, useTransition } from "react";
import { useSWRConfig } from "swr";
import { submitApplicantContext } from "@/app/(interview)/interview/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useActiveChat } from "@/hooks/use-active-chat";
import { toast } from "@/components/chat/toast";

const KICKOFF_TEXT = "Good morning, sir. I'm here for my F-1 interview.";

export function ApplicantIntakeForm() {
  const { interviewSessionId, sendMessage, chatId } = useActiveChat();
  const { mutate } = useSWRConfig();
  const [isPending, startTransition] = useTransition();
  const [degreeLevel, setDegreeLevel] = useState("masters");
  const [fundingSource, setFundingSource] = useState("family");

  if (!interviewSessionId) {
    return null;
  }

  const onSubmit = (formData: FormData) => {
    formData.set("degreeLevel", degreeLevel);
    formData.set("fundingSource", fundingSource);
    startTransition(async () => {
      try {
        await submitApplicantContext(interviewSessionId, formData);
        await mutate(
          `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/messages?chatId=${chatId}`
        );
        sendMessage({
          role: "user",
          parts: [{ type: "text", text: KICKOFF_TEXT }],
        });
      } catch (err) {
        toast({
          type: "error",
          description: err instanceof Error ? err.message : "Failed to submit",
        });
      }
    });
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8">
      <div className="rounded-xl border bg-card p-6 shadow-sm">
        <header className="mb-5">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Pre-interview paperwork
          </p>
          <h2 className="mt-1 text-lg font-semibold">DS-160 / I-20 summary</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            The officer already has your file on the desk. Fill this in so they
            know what you're applying for. Then the interview begins.
          </p>
        </header>

        <form action={onSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Full name" name="fullName" required />
            <Field
              label="Home country"
              name="homeCountry"
              required
              placeholder="Bangladesh"
            />
            <Field
              label="University"
              name="university"
              required
              placeholder="UT Austin"
            />
            <Field
              label="Program"
              name="program"
              required
              placeholder="MS Computer Science"
            />

            <div className="space-y-1.5">
              <Label htmlFor="degreeLevel">Degree level</Label>
              <Select onValueChange={setDegreeLevel} value={degreeLevel}>
                <SelectTrigger id="degreeLevel">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bachelors">Bachelor's</SelectItem>
                  <SelectItem value="masters">Master's</SelectItem>
                  <SelectItem value="phd">PhD</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fundingSource">Funding source</Label>
              <Select onValueChange={setFundingSource} value={fundingSource}>
                <SelectTrigger id="fundingSource">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="self">Self-funded</SelectItem>
                  <SelectItem value="family">Family sponsor</SelectItem>
                  <SelectItem value="scholarship">Scholarship</SelectItem>
                  <SelectItem value="loan">Education loan</SelectItem>
                  <SelectItem value="mixed">Mixed</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Field
              label="Sponsor relationship"
              name="sponsorRelationship"
              placeholder="Father, employer…"
            />
            <Field
              label="Annual cost (I-20, USD)"
              name="estimatedAnnualCostUSD"
              type="number"
              placeholder="65000"
            />
          </div>

          <Field
            label="Prior US visa history"
            name="priorVisaHistory"
            placeholder="e.g. B-2 visitor 2022, no refusals"
          />

          <div className="space-y-1.5">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              name="notes"
              rows={2}
              placeholder="Optional"
            />
          </div>

          <div className="flex justify-end pt-1">
            <Button disabled={isPending} type="submit">
              {isPending ? "Approaching the window…" : "Approach the window"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({
  label,
  name,
  type = "text",
  required,
  placeholder,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>
        {label}
        {required ? <span className="ml-1 text-destructive">*</span> : null}
      </Label>
      <Input
        id={name}
        name={name}
        type={type}
        required={required}
        placeholder={placeholder}
      />
    </div>
  );
}
