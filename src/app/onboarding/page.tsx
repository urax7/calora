import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { ProfileForm } from "@/components/profile-form";
import { getSession } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getDict } from "@/lib/i18n";

export default async function OnboardingPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.t > 0) redirect("/");
  const t = getDict(await getLang());

  return (
    <main className="mx-auto w-full max-w-[480px] px-6 pb-12 pt-8">
      <Logo className="h-7" />
      <h1 className="mt-10 text-2xl font-semibold">{t.profileTitle}</h1>
      <p className="mt-2 text-[15px] leading-[1.7] text-muted-foreground">{t.profileLead}</p>
      <div className="mt-8">
        <ProfileForm
          mode="onboarding"
          defaults={{ name: session.n, gender: "", age: "", height_cm: "", weight_kg: "", activity: "" }}
        />
      </div>
    </main>
  );
}
