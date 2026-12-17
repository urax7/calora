"use client";

import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { MoonIcon, SunIcon } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { cn } from "@/lib/utils";

const pill =
  "inline-flex h-9 items-center justify-center rounded-full border border-border px-3.5 text-[13px] font-medium text-foreground transition-colors hover:bg-muted";

export function LangToggle({ className }: { className?: string }) {
  const { lang, t } = useI18n();
  const router = useRouter();
  return (
    <button
      type="button"
      className={cn(pill, className)}
      lang={lang === "ar" ? "en" : "ar"}
      onClick={() => {
        document.cookie = `lang=${lang === "ar" ? "en" : "ar"}; path=/; max-age=31536000; samesite=lax`;
        router.refresh();
      }}
    >
      {t.switchLang}
    </button>
  );
}

export function ThemeToggle({ className }: { className?: string }) {
  const { t } = useI18n();
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <button
      type="button"
      aria-label={t.toggleTheme}
      title={t.toggleTheme}
      className={cn(pill, "w-9 px-0", className)}
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      <MoonIcon className="size-[18px] dark:hidden" aria-hidden />
      <SunIcon className="hidden size-[18px] dark:block" aria-hidden />
    </button>
  );
}
