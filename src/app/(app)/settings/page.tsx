import { PageHeader } from "@/components/shell/page-header";
import { Card } from "@/components/today/card";
import { LangToggle, ThemeToggle } from "@/components/prefs";
import { getLang } from "@/lib/lang";
import { getDict } from "@/lib/i18n";

export default async function SettingsPage() {
  const t = getDict(await getLang());
  return (
    <div className="pb-12">
      <PageHeader title={t.nav.settings} />
      <Card className="max-w-[640px] p-0">
        <div className="flex items-center justify-between px-[22px] py-4">
          <span className="text-[15px]">{t.language}</span>
          <LangToggle />
        </div>
        <div className="flex items-center justify-between border-t border-card-line px-[22px] py-4">
          <span className="text-[15px]">{t.theme}</span>
          <ThemeToggle />
        </div>
      </Card>
    </div>
  );
}
