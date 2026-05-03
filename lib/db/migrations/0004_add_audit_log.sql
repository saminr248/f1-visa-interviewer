CREATE TABLE IF NOT EXISTS "AuditLog" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "timestamp" timestamp DEFAULT now() NOT NULL,
  "userId" uuid REFERENCES "User"("id"),
  "action" varchar(100) NOT NULL,
  "resource" varchar(50),
  "resourceId" varchar(255),
  "outcome" varchar(10) NOT NULL,
  "metadata" json,
  "ip" varchar(45)
);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "audit_log_user_idx" ON "AuditLog" ("userId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "audit_log_action_idx" ON "AuditLog" ("action");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "audit_log_timestamp_idx" ON "AuditLog" ("timestamp");
