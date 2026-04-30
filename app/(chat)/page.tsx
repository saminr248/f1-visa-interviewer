import { startInterview } from "@/lib/interview/actions";

export default async function Page() {
  await startInterview();
  return null;
}
