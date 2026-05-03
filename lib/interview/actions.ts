"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ApplicantContext } from "@/lib/ai/prompts";
import { logAudit } from "@/lib/audit";
import { getUser } from "@/lib/auth";
import {
  createInterviewSession,
  getInterviewSessionById,
  getLatestPendingInterviewSession,
  saveChat,
  setApplicantContext,
} from "@/lib/db/queries";
import { generateUUID } from "@/lib/utils";

export async function startInterview() {
  const appUser = await getUser();
  if (!appUser) {
    redirect("/sign-in");
  }

  // Reuse an existing session whose intake form was never submitted
  const pending = await getLatestPendingInterviewSession({
    userId: appUser.id,
  });
  if (pending?.chatId) {
    redirect(`/chat/${pending.chatId}`);
  }

  // No pending session — create a fresh one
  const chatId = generateUUID();

  const today = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  await saveChat({
    id: chatId,
    userId: appUser.id,
    title: `F-1 Interview ${today}`,
    visibility: "private",
  });

  await createInterviewSession({
    userId: appUser.id,
    chatId,
  });

  logAudit({ userId: appUser.id, action: "interview.start", outcome: "success", resource: "interviewSession", resourceId: chatId });

  redirect(`/chat/${chatId}`);
}

function parseOptionalInt(
  value: FormDataEntryValue | null
): number | undefined {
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
  const appUser = await getUser();
  if (!appUser) {
    logAudit({ action: "interview.context", outcome: "denied", resource: "interviewSession", resourceId: sessionId, metadata: { reason: "unauthenticated" } });
    throw new Error("Unauthorized");
  }

  const row = await getInterviewSessionById({ id: sessionId });
  if (!row || row.userId !== appUser.id) {
    logAudit({ userId: appUser.id, action: "interview.context", outcome: "denied", resource: "interviewSession", resourceId: sessionId, metadata: { reason: "forbidden" } });
    throw new Error("Forbidden");
  }

  const fullName = String(formData.get("fullName") ?? "").trim();
  const homeCountry = String(formData.get("homeCountry") ?? "").trim();
  const university = String(formData.get("university") ?? "").trim();
  const major = String(formData.get("major") ?? "").trim();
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

  const fundingDeficitUSD = parseOptionalInt(formData.get("fundingDeficitUSD"));

  if (
    !(
      fullName &&
      homeCountry &&
      university &&
      major &&
      fundingDeficitUSD != null
    )
  ) {
    throw new Error("Missing required fields");
  }

  const immigrationPetitionRaw = String(
    formData.get("immigrationPetitionFiled") ?? "no"
  ).trim();
  const immigrationPetitionFiled = immigrationPetitionRaw === "yes";

  const applicantContext: ApplicantContext = {
    fullName,
    homeCountry,
    university,
    major,
    degreeLevel,
    fundingSource,
    fundingDeficitUSD,
    immigrationPetitionFiled,
    notes: parseOptionalString(formData.get("notes")),
  };

  await setApplicantContext({ id: sessionId, applicantContext });
  logAudit({ userId: appUser.id, action: "interview.context", outcome: "success", resource: "interviewSession", resourceId: sessionId });
  revalidatePath(`/chat/${row.chatId}`);
}
