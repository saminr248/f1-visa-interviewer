-- Drop dead columns from User table (leftover from next-auth)
ALTER TABLE "User" DROP COLUMN IF EXISTS "password";--> statement-breakpoint
ALTER TABLE "User" DROP COLUMN IF EXISTS "name";--> statement-breakpoint
ALTER TABLE "User" DROP COLUMN IF EXISTS "emailVerified";--> statement-breakpoint
ALTER TABLE "User" DROP COLUMN IF EXISTS "image";--> statement-breakpoint
ALTER TABLE "User" DROP COLUMN IF EXISTS "isAnonymous";--> statement-breakpoint

-- Drop dead tables (leftover from template artifact system)
DROP TABLE IF EXISTS "Suggestion";--> statement-breakpoint
DROP TABLE IF EXISTS "Document";
