"use client";

import { useRef, useState } from "react";
import { CameraIcon, SendHorizontalIcon } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { cn } from "@/lib/utils";

/**
 * Type what you ate and send it, or snap a photo. Text typed before picking a
 * photo goes with the photo as its note.
 */
export function Composer({
  onText,
  onPhoto,
  disabled,
  className,
}: {
  onText: (text: string) => void;
  onPhoto: (file: File, note: string) => void;
  disabled?: boolean;
  className?: string;
}) {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const clean = text.trim();
  const canSend = clean.length >= 2 && !disabled;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!canSend) return;
        onText(clean);
        setText("");
      }}
      className={cn(
        "shadow-lift flex h-[66px] items-center gap-2.5 rounded-2xl border border-chip-line bg-surface transition-colors focus-within:border-primary/50 p-[9px] ps-5",
        className,
      )}
    >
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={500}
        aria-label={t.composerLabel}
        placeholder={t.composerPlaceholder}
        className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-faint/80"
      />
      <button
        type="submit"
        disabled={!canSend}
        aria-label={t.send}
        title={t.send}
        className="grid size-12 shrink-0 place-items-center rounded-[10px] bg-track text-primary transition-[filter,opacity] hover:brightness-125 disabled:opacity-60 disabled:hover:brightness-100"
      >
        <SendHorizontalIcon className="size-[19px]" strokeWidth={1.9} aria-hidden />
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={() => fileRef.current?.click()}
        className="flex h-12 shrink-0 items-center gap-2 rounded-[10px] bg-primary px-5 text-sm font-bold text-primary-foreground transition-[filter] hover:brightness-105 active:brightness-95 disabled:opacity-60"
      >
        <CameraIcon className="size-[18px]" strokeWidth={2} aria-hidden />
        {t.snapMeal}
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          onPhoto(file, clean.slice(0, 200));
          setText("");
        }}
      />
    </form>
  );
}
