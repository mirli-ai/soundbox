import { useEffect, useRef } from "react";

import { count, useText } from "@/i18n/app";
import { callsText } from "@/i18n/en/app/calls";
import { fmt } from "@/i18n/format";
import { Button } from "@/components/ui/button";

import { clock } from "../prefs";
import type { EndedInfo } from "../use-call";

/**
 * The "call ended" screen: the mic and audio are off, you stay where you were,
 * with a summary and two ways out (ported from the spike's ended.js).
 */
export function CallEnded({ who, photo, info, onAgain, onHome }: {
  who: string; photo?: string | null; info: EndedInfo; onAgain: () => void; onHome: () => void;
}) {
  const t = useText(callsText).ended;
  const reason = (t.reasons as Record<string, string | undefined>)[info.reason];
  const again = useRef<HTMLButtonElement>(null);
  useEffect(() => again.current?.focus(), []);
  const last = info.last.length > 220 ? info.last.slice(0, 220).trimEnd() + "…" : info.last;
  return (
    <div
      role="dialog"
      aria-label={t.label}
      className="fixed inset-0 z-50 grid place-items-center bg-background/90 px-5 py-6 backdrop-blur-sm animate-in fade-in duration-500"
    >
      <div className="grid w-full max-w-[560px] justify-items-start gap-5">
        <div className="flex items-center gap-3.5">
          {photo ? <img alt="" src={photo} className="size-16 rounded-full border border-border object-cover" /> : null}
          <span className="font-log text-sm text-muted-foreground">
            {fmt(t.summary, { name: who, time: clock(info.seconds) })}
            {info.replies ? ` · ${count(t.replies, info.replies)}` : ""}
          </span>
        </div>
        <h2 className="font-display text-[clamp(48px,9vw,96px)] leading-[.88] font-extrabold uppercase tracking-wide">{t.title}</h2>
        {reason ? <p className="text-sm text-muted-foreground">{reason}</p> : null}
        {info.problem ? <p className="text-sm text-danger" role="alert">{info.problem}</p> : null}
        {last ? <blockquote className="max-w-[46ch] border-l-2 border-border-strong pl-3.5 text-[17px] leading-snug text-muted-foreground">{last}</blockquote> : null}
        <div className="flex flex-wrap gap-2.5">
          <Button ref={again} size="lg" className="h-12 px-6 text-base" onClick={onAgain}>{fmt(t.again, { name: who })}</Button>
          <Button variant="outline" size="lg" className="h-12 px-6 text-base" onClick={onHome}>{t.back}</Button>
        </div>
      </div>
    </div>
  );
}
