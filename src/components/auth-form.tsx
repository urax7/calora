"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/logo";
import { LangToggle, ThemeToggle } from "@/components/prefs";
import { useI18n } from "@/components/i18n-provider";
import { api } from "@/lib/client";
import type { ErrorCode } from "@/lib/types";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const { t } = useI18n();
  const router = useRouter();
  const id = useId();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<ErrorCode | null>(null);
  const [pending, setPending] = useState(false);
  const isSignup = mode === "signup";

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const res = await api<{ needsProfile: boolean }>(isSignup ? "/api/auth/signup" : "/api/auth/login", {
      method: "POST",
      body: { username: username.trim().toLowerCase(), password },
    });
    if (!res.ok) {
      setError(res.error);
      setPending(false);
      return;
    }
    router.replace(res.data.needsProfile ? "/onboarding" : "/");
    router.refresh();
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col px-7 pb-10">
      <div className="flex justify-end gap-1.5 pt-5">
        <ThemeToggle />
        <LangToggle />
      </div>

      <div className="pt-14">
        <Logo className="h-10" />
        <p className="mt-5 max-w-[30ch] text-base leading-[1.7] text-muted-foreground">{t.appTagline}</p>
      </div>

      <form onSubmit={onSubmit} className="mt-9 flex flex-col gap-4" noValidate>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-u`} className="text-sm font-medium">
            {t.username}
          </Label>
          <Input
            id={`${id}-u`}
            name="username"
            dir="ltr"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
            minLength={3}
            maxLength={24}
            pattern="[a-zA-Z0-9_.]{3,24}"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            aria-describedby={isSignup ? `${id}-uh` : undefined}
            aria-invalid={error === "conflict" || undefined}
            className="h-13 rounded-lg bg-card px-4 text-[15px] rtl:text-right"
          />
          {isSignup && (
            <p id={`${id}-uh`} className="text-[13px] text-muted-foreground">
              {t.usernameHint}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-p`} className="text-sm font-medium">
            {t.password}
          </Label>
          <Input
            id={`${id}-p`}
            name="password"
            type="password"
            dir="ltr"
            autoComplete={isSignup ? "new-password" : "current-password"}
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-describedby={isSignup ? `${id}-ph` : undefined}
            className="h-13 rounded-lg bg-card px-4 text-[15px] rtl:text-right"
          />
          {isSignup && (
            <p id={`${id}-ph`} className="text-[13px] text-muted-foreground">
              {t.passwordHint}
            </p>
          )}
        </div>

        <p role="alert" aria-live="polite" className="min-h-5 text-sm text-destructive">
          {error ? t.errors[error] : ""}
        </p>

        <Button
          type="submit"
          disabled={pending || username.trim().length < 3 || password.length < (isSignup ? 8 : 1)}
          className="h-14 rounded-full text-base font-semibold"
        >
          {pending ? (isSignup ? t.creatingAccount : t.signingIn) : isSignup ? t.createAccount : t.signIn}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        {isSignup ? t.haveAccount : t.firstTime}{" "}
        <Link
          href={isSignup ? "/login" : "/signup"}
          className="rounded-sm font-semibold text-brand-ink underline-offset-4 hover:underline"
        >
          {isSignup ? t.signIn : t.createAccount}
        </Link>
      </p>
    </main>
  );
}
