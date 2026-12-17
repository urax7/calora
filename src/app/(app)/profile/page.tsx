import { PageHeader } from "@/components/shell/page-header";
import { Card } from "@/components/today/card";
import { ProfileForm } from "@/components/profile-form";
import { SignOutButton } from "@/components/sign-out-button";
import { callN8n } from "@/lib/n8n";
import { getSession } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { fmt, getDict } from "@/lib/i18n";
import { macroTargets } from "@/lib/nutrition";
import type { Activity, Gender } from "@/lib/types";

type UserRow = {
  name?: string;
  gender?: string;
  age?: number | string;
  height_cm?: number | string;
  weight_kg?: number | string;
  activity?: string;
};

export default async function ProfilePage() {
  const session = await getSession();
  const t = getDict(await getLang());
  const target = session?.t ?? 0;

  // Only profile fields are read here; the password hash never leaves the server.
  const res = session ? await callN8n<{ user: UserRow }>("get_user", { username: session.u }) : null;
  const u: UserRow = res?.ok ? res.data.user : {};
  const s = (x: unknown) => (x === undefined || x === null ? "" : String(x));
  const goals = macroTargets(target);

  return (
    <div className="pb-12">
      <PageHeader title={t.profileTitle2} subtitle={session ? `@${session.u}` : undefined} />
      <div className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] items-start gap-[22px]">
        <Card>
          <h2 className="mb-6 text-[17px] font-bold">{t.profileEditTitle}</h2>
          <ProfileForm
            mode="edit"
            defaults={{
              name: s(u.name) || session?.n || "",
              gender: (u.gender === "male" || u.gender === "female" ? u.gender : "") as Gender | "",
              age: s(u.age),
              height_cm: s(u.height_cm),
              weight_kg: s(u.weight_kg),
              activity: (s(u.activity) as Activity) || "",
            }}
          />
        </Card>
        <div className="flex flex-col gap-[22px]">
          <Card>
            <p className="text-xs text-faint">{t.dailyTarget}</p>
            <p className="mt-1.5">
              <span className="num text-[34px] leading-none font-bold" style={{ fontFamily: "var(--font-poppins)" }}>
                {fmt(target)}
              </span>
              <span className="ms-1.5 text-sm text-muted-foreground">{t.kcal}</span>
            </p>
            <h2 className="mt-6 text-sm font-semibold">{t.macroTargets}</h2>
            <dl className="mt-3 divide-y divide-card-line">
              {(
                [
                  [t.protein, goals.protein, "var(--primary)"],
                  [t.carbs, goals.carbs, "var(--ember)"],
                  [t.fat, goals.fat, "var(--amber)"],
                ] as const
              ).map(([label, g, color]) => (
                <div key={label} className="flex items-center justify-between py-2.5 text-sm">
                  <dt className="flex items-center gap-2 text-muted-foreground">
                    <span aria-hidden className="size-2 rounded-full" style={{ background: color }} />
                    {label}
                  </dt>
                  <dd className="num font-bold">
                    {g}
                    {t.gram}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-xs leading-[1.7] text-faint">{t.macroNote}</p>
          </Card>
          <Card className="p-2">
            <SignOutButton label={t.signOut} />
          </Card>
        </div>
      </div>
    </div>
  );
}
