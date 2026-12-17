import { TodayView } from "@/components/today-view";
import { getSession } from "@/lib/session";

export default async function HomePage() {
  const session = await getSession();
  return <TodayView target={session?.t ?? 0} />;
}
