import { cn } from "@/lib/utils";

/** Title and subtitle at the start, optional actions at the end. */
export function PageHeader({
  title,
  subtitle,
  actions,
  className,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("flex items-start justify-between gap-6 pt-[28px] pb-[26px]", className)}>
      <div className="min-w-0">
        <h1 className="text-[28px] leading-[1.25] font-bold tracking-[-0.01em]" aria-live="polite">
          {title}
        </h1>
        {subtitle && <p className="num mt-1.5 text-[13px] text-faint">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2 pt-2.5">{actions}</div>}
    </header>
  );
}
