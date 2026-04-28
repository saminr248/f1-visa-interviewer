"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { auth } from "@/app/(auth)/auth";
import type { ApplicantContext } from "@/lib/ai/prompts";
import {
  createInterviewSession,
  getInterviewSessionById,
  saveChat,
  setApplicantContext,
} from "@/lib/db/queries";
import { generateUUID } from "@/lib/utils";

export async function startInterview() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const chatId = generateUUID();

  await saveChat({
    id: chatId,
    userId: session.user.id,
    title: "F-1 Interview",
    visibility: "private",
  });

  await createInterviewSession({
    userId: session.user.id,
    chatId,
  });

  redirect(`/chat/${chatId}`);
}

function parseOptionalInt(value: FormDataEntryValue | null): number | undefined {
  if (typeof value !== "string" || value.trim() === "") {
    return;
  }
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? n : undefined;
}

function parseOptionalString(
  value: FormDataEntryValue | null
): string | undefined {
  if (typeof value !== "string" || value.trim() === "") {
    return;
  }
  return value.trim();
}

export async function submitApplicantContext(
  sessionId: string,
  formData: FormData
) {
  const session = await auth();
  if (!session?.user) {
    throw new Error("Unauthorized");
  }

  const row = await getInterviewSessionById({ id: sessionId });
  if (!row || row.userId !== session.user.id) {
    throw new Error("Forbidden");
  }

  const fullName = String(formData.get("fullName") ?? "").trim();
  const homeCountry = String(formData.get("homeCountry") ?? "").trim();
  const university = String(formData.get("university") ?? "").trim();
  const program = String(formData.get("program") ?? "").trim();
  const degreeLevel = String(formData.get("degreeLevel") ?? "") as
    | "bachelors"
    | "masters"
    | "phd";
  const fundingSource = String(formData.get("fundingSource") ?? "") as
    | "self"
    | "family"
    | "scholarship"
    | "loan"
    | "mixed";

  if (!(fullName && homeCountry && university && program)) {
    throw new Error("Missing required fields");
  }

  const applicantContext: ApplicantContext = {
    fullName,
    homeCountry,
    university,
    program,
    degreeLevel,
    fundingSource,
    sponsorRelationship: parseOptionalString(formData.get("sponsorRelationship")),
    estimatedAnnualCostUSD: parseOptionalInt(
      formData.get("estimatedAnnualCostUSD")
    ),
    priorVisaHistory: parseOptionalString(formData.get("priorVisaHistory")),
    notes: parseOptionalString(formData.get("notes")),
  };

  await setApplicantContext({ id: sessionId, applicantContext });
  revalidatePath(`/chat/${row.chatId}`);
}
