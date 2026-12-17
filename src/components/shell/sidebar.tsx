"use client";

/* eslint-disable @next/next/no-img-element -- local SVG mark */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import {
  BookmarkIcon,
  CalendarDaysIcon,
  ChevronRightIcon,
  CircleIcon,
  DropletIcon,
  MessageSquareIcon,
  SettingsIcon,
  TrendingUpIcon,
  UserRoundIcon,
  type LucideIcon,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { useI18n } from "@/components/i18n-provider";
import { cn } from "@/lib/utils";

type NavKey = "today" | "chat" | "log" | "progress" | "saved" | "water" | "settings" | "profile";

const MAIN: { key: NavKey; href: string; icon: LucideIcon }[] = [
  { key: "today", href: "/", icon: CircleIcon },
  { key: "chat", href: "/chat", icon: MessageSquareIcon },
  { key: "log", href: "/log", icon: CalendarDaysIcon },
  { key: "progress", href: "/progress", icon: TrendingUpIcon },
  { key: "saved", href: "/saved", icon: BookmarkIcon },
  { key: "water", href: "/water", icon: DropletIcon },
];
const FOOT: typeof MAIN = [
  { key: "settings", href: "/settings", icon: SettingsIcon },
  { key: "profile", href: "/profile", icon: UserRoundIcon },
];

// The collapsed state lives in localStorage so it survives reloads.
const KEY = "calora.nav.collapsed";
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const read = () => localStorage.getItem(KEY) === "1";
function setCollapsed(v: boolean) {
  localStorage.setItem(KEY, v ? "1" : "0");
  listeners.forEach((fn) => fn());
}

export function Sidebar() {
  const { t } = useI18n();
  const pathname = usePathname();
  const collapsed = useSyncExternalStore(subscribe, read, () => false);

  const item = ({ key, href, icon: Icon }: (typeof MAIN)[number]) => {
    const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
    return (
      <li key={key}>
        <Link
          href={href}
          aria-current={active ? "page" : undefined}
          title={collapsed ? t.nav[key] : undefined}
          className={cn(
            "flex h-11 items-center gap-3 rounded-[10px] px-4 text-[14.5px] transition-colors",
            collapsed && "justify-center px-0",
            active
              ? "bg-nav-active font-semibold text-brand-ink"
              : "text-muted-foreground hover:bg-surface hover:text-foreground",
          )}
        >
          <Icon className="size-[18px] shrink-0" strokeWidth={1.9} aria-hidden />
          <span className={cn(collapsed && "sr-only")}>{t.nav[key]}</span>
        </Link>
      </li>
    );
  };

  return (
    <aside
      className={cn(
        "sticky top-0 flex h-dvh shrink-0 flex-col border-e border-sidebar-line bg-sidebar transition-[width] duration-200",
        collapsed ? "w-[84px]" : "w-[248px]",
      )}
    >
      <div className={cn("flex h-[92px] items-center justify-between px-[26px]", collapsed && "flex-col justify-center gap-3 px-0")}>
        <Link href="/" aria-label="Calora" className="flex h-[26px] items-center">
          {collapsed ? <img src="/mark.svg" alt="" className="size-8 rounded-lg" /> : <Logo className="h-[30px]" />}
        </Link>
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? t.expandNav : t.collapseNav}
          aria-expanded={!collapsed}
          className="grid size-9 place-items-center rounded-lg border border-sidebar-line text-muted-foreground transition-colors hover:bg-surface hover:text-foreground"
        >
          <ChevronRightIcon className={cn("size-4", collapsed ? "ltr:rotate-0 rtl:rotate-180" : "ltr:rotate-180")} aria-hidden />
        </button>
      </div>

      <nav aria-label="Calora" className="flex flex-1 flex-col px-4">
        <ul className="flex flex-col gap-1.5">{MAIN.map(item)}</ul>
        <ul className="mt-auto mb-6 flex flex-col gap-1.5 border-t border-sidebar-line pt-6">{FOOT.map(item)}</ul>
      </nav>
    </aside>
  );
}
