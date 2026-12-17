"use client";

/* eslint-disable @next/next/no-img-element -- local data: URL previews */
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { CheckIcon } from "lucide-react";
import { PageHeader } from "@/components/shell/page-header";
import { Composer } from "@/components/composer";
import { ItemsList } from "@/components/items-list";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/i18n-provider";
import { nowLocal, resizeImage } from "@/lib/client";
import { fmt } from "@/lib/i18n";
import { analyzeMeal, logMeal, type MealSource } from "@/lib/meal-actions";
import { cn } from "@/lib/utils";
import type { ErrorCode, MealDraft } from "@/lib/types";

type At = { date: string; time: string };
type Reply =
  | { kind: "thinking" }
  | { kind: "draft"; draft: MealDraft; status: "ask" | "logging" | "logged" | "skipped" }
  | { kind: "not_food"; photo: boolean }
  | { kind: "error"; error: ErrorCode };
type Turn = { id: number; source: MealSource; at: At; reply: Reply };

const noteOf = (s: MealSource) => (s.kind === "photo" ? s.note : s.text).slice(0, 200);

/** A chat-style way to log meals: send text or a photo, get the count back, say yes to log it. */
export function ChatView() {
  const { t } = useI18n();
  const [turns, setTurns] = useState<Turn[]>([]);
  const nextId = useRef(1);
  const endRef = useRef<HTMLDivElement>(null);
  const busy = turns.some((x) => x.reply.kind === "thinking" || (x.reply.kind === "draft" && x.reply.status === "logging"));

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns]);

  const setReply = (id: number, reply: Reply) => setTurns((list) => list.map((x) => (x.id === id ? { ...x, reply } : x)));

  async function send(source: MealSource) {
    const id = nextId.current++;
    const at = nowLocal();
    setTurns((list) => [...list, { id, source, at, reply: { kind: "thinking" } }]);
    const res = await analyzeMeal(source, at);
    if (res.ok) setReply(id, { kind: "draft", draft: res.data.draft, status: "ask" });
    else if (res.error === "not_food") setReply(id, { kind: "not_food", photo: source.kind === "photo" });
    else setReply(id, { kind: "error", error: res.error });
  }

  async function confirm(turn: Turn) {
    if (turn.reply.kind !== "draft") return;
    const { draft } = turn.reply;
    setReply(turn.id, { kind: "draft", draft, status: "logging" });
    const res = await logMeal({ title: draft.title, items: draft.items, note: noteOf(turn.source), ...turn.at });
    if (!res.ok) {
      toast.error(t.errors[res.error]);
      setReply(turn.id, { kind: "draft", draft, status: "ask" });
      return;
    }
    setReply(turn.id, { kind: "draft", draft, status: "logged" });
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <PageHeader title={t.chatTitle} subtitle={t.chatLead} />
      <ol className="mx-auto flex w-full max-w-[778px] flex-1 flex-col gap-5" aria-live="polite">
        <li>
          <BotBubble>{t.chatHello}</BotBubble>
        </li>
        {turns.map((turn) => (
          <li key={turn.id} className="flex flex-col gap-5">
            <UserBubble source={turn.source} />
            <BotReply turn={turn} onYes={() => confirm(turn)} onNo={() => turn.reply.kind === "draft" && setReply(turn.id, { ...turn.reply, status: "skipped" })} />
          </li>
        ))}
      </ol>
      <div ref={endRef} />
      <div className="sticky bottom-0 z-20 mt-6 flex justify-center bg-gradient-to-t from-background from-45% to-transparent pt-10 pb-6">
        <Composer
          className="w-full max-w-[778px]"
          disabled={busy}
          onText={(text) => send({ kind: "text", text })}
          onPhoto={async (file, note) => {
            try {
              send({ kind: "photo", photo: await resizeImage(file), note });
            } catch {
              toast.error(t.photoUnreadable);
            }
          }}
        />
      </div>
    </div>
  );
}

function BotBubble({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className="flex items-start gap-3">
      <img src="/mark.svg" alt="Calora" className="mt-0.5 size-8 shrink-0 rounded-lg" />
      <div className={cn("max-w-[560px] rounded-2xl rounded-ss-md border border-card-line bg-card px-4 py-3 text-[15px] leading-[1.7]", className)}>
        {children}
      </div>
    </div>
  );
}

function UserBubble({ source }: { source: MealSource }) {
  const { t } = useI18n();
  return (
    <div className="flex justify-end">
      <div className="max-w-[460px] overflow-hidden rounded-2xl rounded-se-md bg-nav-active text-[15px] leading-[1.7]">
        {source.kind === "photo" ? (
          <>
            <img src={source.photo.previewUrl} alt={t.chatPhoto} className="max-h-[260px] w-full object-cover" />
            {source.note && <p className="px-4 py-2.5">{source.note}</p>}
          </>
        ) : (
          <p className="px-4 py-2.5">{source.text}</p>
        )}
      </div>
    </div>
  );
}

function BotReply({ turn, onYes, onNo }: { turn: Turn; onYes: () => void; onNo: () => void }) {
  const { t } = useI18n();
  const r = turn.reply;
  if (r.kind === "thinking")
    return (
      <BotBubble>
        <span className="inline-flex items-center gap-2 text-muted-foreground">
          <span className="flex gap-1" aria-hidden>
            {[0, 1, 2].map((i) => (
              <span key={i} className="size-1.5 animate-pulse rounded-full bg-primary" style={{ animationDelay: `${i * 160}ms` }} />
            ))}
          </span>
          {t.analyzing}
        </span>
      </BotBubble>
    );
  if (r.kind === "not_food") return <BotBubble>{r.photo ? `${t.notFoodTitle}. ${t.notFoodBody}` : t.notFoodText}</BotBubble>;
  if (r.kind === "error") return <BotBubble className="text-destructive">{t.errors[r.error]}</BotBubble>;

  const { draft, status } = r;
  return (
    <BotBubble className="w-[460px] px-5 py-4">
      <div className="flex items-start justify-between gap-4">
        <p className="font-bold">{draft.title}</p>
        <p className="shrink-0 whitespace-nowrap">
          <span className="num text-lg font-bold">{fmt(draft.total.calories)}</span>
          <span className="ms-1 text-xs text-faint">{t.kcal}</span>
        </p>
      </div>
      <p className="num text-xs text-faint">
        {t.macroShort.protein} {Math.round(draft.total.protein)} · {t.macroShort.carbs} {Math.round(draft.total.carbs)} ·{" "}
        {t.macroShort.fat} {Math.round(draft.total.fat)}
      </p>
      <ItemsList items={draft.items} className="mt-2" />
      {draft.notes && <p className="mt-1 text-[13px] text-faint">{draft.notes}</p>}
      {status === "ask" || status === "logging" ? (
        <>
          <p className="mt-4 font-semibold">{t.logQuestion}</p>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <Button onClick={onYes} disabled={status === "logging"} className="h-10 rounded-[10px] font-semibold">
              {status === "logging" ? t.logging : t.logMeal}
            </Button>
            <Button
              variant="outline"
              onClick={onNo}
              disabled={status === "logging"}
              className="h-10 rounded-[10px] border-chip-line bg-transparent"
            >
              {t.skip}
            </Button>
          </div>
        </>
      ) : (
        <p className={cn("mt-4 flex items-center gap-1.5 text-sm", status === "logged" ? "text-brand-ink" : "text-faint")}>
          {status === "logged" && <CheckIcon className="size-4" aria-hidden />}
          {status === "logged" ? t.chatLogged : t.chatSkipped}
        </p>
      )}
    </BotBubble>
  );
}
