import { cn } from "@/lib/utils";

/** The panel used across the app: card surface, thin line, 18px corners. */
export function Card({ className, ...props }: React.ComponentProps<"section">) {
  return <section className={cn("rounded-[18px] border border-card-line bg-card p-[22px]", className)} {...props} />;
}

export function CardHead({ title, aside, id }: { title: React.ReactNode; aside?: React.ReactNode; id?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <h2 id={id} className="text-[17px] font-bold">
        {title}
      </h2>
      {aside && <div className="text-xs text-faint">{aside}</div>}
    </div>
  );
}
