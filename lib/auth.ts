import "server-only";

import { auth } from "@clerk/nextjs/server";
import { getOrCreateUserByClerkId } from "@/lib/db/queries";

export type AppUser = {
  id: string;
  email: string;
};

export async function getUser(): Promise<AppUser | null> {
  const { userId, sessionClaims } = await auth();
  if (!userId) {
    return null;
  }

  const email =
    (sessionClaims?.email as string | undefined) ?? `${userId}@clerk.local`;

  return getOrCreateUserByClerkId({ clerkUserId: userId, email });
}
