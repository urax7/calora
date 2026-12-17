"use client";

import { createContext, useContext } from "react";
import { Direction } from "radix-ui";
import { dirOf, getDict, type Dict } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

type I18n = { lang: Lang; dir: "rtl" | "ltr"; t: Dict };

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  const dir = dirOf(lang);
  return (
    <I18nContext.Provider value={{ lang, dir, t: getDict(lang) }}>
      <Direction.Provider dir={dir}>{children}</Direction.Provider>
    </I18nContext.Provider>
  );
}

export function useI18n(): I18n {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
