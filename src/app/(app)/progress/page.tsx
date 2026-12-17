import { ProgressView } from "@/components/progress-view";
import { getSession } from "@/lib/session";

export default async function ProgressPage() {
  const session = await getSession();
  return <ProgressView target={session?.t ?? 0} />;
}
