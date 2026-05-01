ALTER TABLE "User" ADD COLUMN "clerkUserId" text;--> statement-breakpoint
ALTER TABLE "User" ADD CONSTRAINT "User_clerkUserId_unique" UNIQUE("clerkUserId");