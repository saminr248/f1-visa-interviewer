import "server-only";

import { after } from "next/server";
import { db } from "@/lib/db/queries";
import { auditLog } from "@/lib/db/schema";

export type AuditEvent = {
  userId?: string | null;
  action: string;
  resource?: string;
  resourceId?: string;
  outcome: "success" | "denied" | "error";
  metadata?: Record<string, unknown>;
  ip?: string | null;
};

export function logAudit(event: AuditEvent) {
  after(async () => {
    try {
      await db.insert(auditLog).values({
        userId: event.userId ?? undefined,
        action: event.action,
        resource: event.resource,
        resourceId: event.resourceId,
        outcome: event.outcome,
        metadata: event.metadata,
        ip: event.ip ?? undefined,
      });

      await sendToDatadog(event);
    } catch (err) {
      console.error("[audit] failed to write audit log:", err);
    }
  });
}

const DD_API_KEY = process.env.DD_API_KEY;
const DD_SITE = process.env.DD_SITE ?? "us3.datadoghq.com";

async function sendToDatadog(event: AuditEvent) {
  if (!DD_API_KEY) return;

  try {
    await fetch(`https://http-intake.logs.${DD_SITE}/api/v2/logs`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "DD-API-KEY": DD_API_KEY,
      },
      body: JSON.stringify([
        {
          ddsource: "visa-app",
          ddtags: `env:${process.env.NODE_ENV},action:${event.action},outcome:${event.outcome}`,
          hostname: "vercel",
          service: "visa-app",
          message: JSON.stringify({
            ...event,
            timestamp: new Date().toISOString(),
          }),
        },
      ]),
    });
  } catch {
    // best-effort
  }
}
