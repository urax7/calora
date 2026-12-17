"use client";

import { fmt } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { MealItem } from "@/lib/types";

/** The items of one meal: name and quantity on the reading side, calories on the other. */
export function ItemsList({ items, className }: { items: MealItem[]; className?: string }) {
  return (
    <ul className={cn("divide-y divide-border", className)}>
      {items.map((item, i) => (
        <li key={i} className="flex items-start justify-between gap-3 py-2.5 text-sm">
          <div className="min-w-0">
            <p className="leading-relaxed">{item.name}</p>
            {item.quantity && <p className="mt-0.5 text-xs text-muted-foreground">{item.quantity}</p>}
          </div>
          <span className="num shrink-0 pt-0.5 font-semibold">{fmt(item.calories)}</span>
        </li>
      ))}
    </ul>
  );
}
