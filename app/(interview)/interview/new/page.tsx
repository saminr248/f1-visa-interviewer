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
import { startInterview } from "./actions";

export default function NewInterviewPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold">F-1 Mock Interview</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          The consular officer already has your DS-160 and I-20 on file. Fill
          this out so they have your paperwork before the interview begins.
        </p>
      </div>

      <form action={startInterview} className="space-y-5">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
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
            placeholder="University of Texas at Austin"
          />
          <Field
            label="Program"
            name="program"
            required
            placeholder="MS Computer Science"
          />

          <div className="space-y-1.5">
            <Label htmlFor="degreeLevel">Degree level</Label>
            <Select defaultValue="masters" name="degreeLevel">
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
            <Select defaultValue="family" name="fundingSource">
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
            placeholder="Father, uncle, employer…"
          />
          <Field
            label="Estimated annual cost (USD, from I-20)"
            name="estimatedAnnualCostUSD"
            type="number"
            placeholder="65000"
          />
        </div>

        <Field
          label="Prior US visa history"
          name="priorVisaHistory"
          placeholder="e.g. B-2 visitor in 2022, no refusals"
        />

        <div className="space-y-1.5">
          <Label htmlFor="notes">Anything else the officer should see</Label>
          <Textarea
            id="notes"
            name="notes"
            rows={3}
            placeholder="Optional. Keep it short — this becomes part of the file."
          />
        </div>

        <div className="flex justify-end pt-2">
          <Button type="submit">Start interview</Button>
        </div>
      </form>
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
