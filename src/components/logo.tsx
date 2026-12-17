/* eslint-disable @next/next/no-img-element -- SVG wordmark, no optimisation needed */
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex", className)} dir="ltr">
      <img src="/logo.svg" alt="Calora" className="h-full w-auto dark:hidden" />
      <img src="/logo-dark.svg" alt="Calora" className="hidden h-full w-auto dark:block" />
    </span>
  );
}
