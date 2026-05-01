import { startInterview } from "@/lib/interview/actions";

export default async function DashboardPage() {
  await startInterview();
  return null;
}
