import { LogView } from "@/components/log-view";
import { getSession } from "@/lib/session";

export default async function LogPage() {
  const session = await getSession();
  return <LogView target={session?.t ?? 0} />;
}
