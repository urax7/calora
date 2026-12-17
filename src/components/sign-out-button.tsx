"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/client";

export function SignOutButton({ label }: { label: string }) {
  const [pending, setPending] = useState(false);
  return (
    <Button
      variant="ghost"
      disabled={pending}
      className="h-12 w-full rounded-lg text-[15px] font-medium text-destructive hover:bg-destructive/10 hover:text-destructive"
      onClick={async () => {
        setPending(true);
        await api("/api/auth/logout", { method: "POST", body: {} });
        // A full reload on purpose: it drops all client state after signing out.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/login");
      }}
    >
      {label}
    </Button>
  );
}
