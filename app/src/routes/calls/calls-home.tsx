import { Mic, Pencil, Phone, Plus } from "@/lib/icons";
import { Link, useNavigate } from "react-router-dom";

import { appIntl, useText } from "@/i18n/app";
import { callsText } from "@/i18n/en/app/calls";
import { fmt } from "@/i18n/format";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { WorkerDown } from "@/calls/components/call-bits";
import { CharacterGrid } from "@/calls/components/character-grid";
import { clock } from "@/calls/prefs";
import { canCall, useCallHistory, useCallStatus, useCharacters } from "@/calls/queries";

/** The Calls area's landing: who you can call, the voice worker's state, and what you've talked. */
export function CallsHomePage() {
  const text = useText(callsText);
  const t = text.home;
  const status = useCallStatus();
  const chars = useCharacters();
  const history = useCallHistory();
  const nav = useNavigate();
  const voiceUp = !!status.data?.voice;
  const byId = new Map((chars.data ?? []).map((c) => [c.id, c]));

  return (
    <div className="grid gap-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1">
          <span className="font-log text-xs text-muted-foreground">{t.eyebrow}</span>
          <h1 className="font-display text-5xl font-extrabold uppercase tracking-wide">{t.title}</h1>
          <p className="max-w-[60ch] text-muted-foreground">
            {t.intro}
          </p>
        </div>
        <ServiceLine loading={status.isLoading} unreachable={status.isError} voice={voiceUp} ready={canCall(status.data)} />
      </header>

      {!status.isLoading && !canCall(status.data) ? (
        <div className="rounded-lg border border-border bg-card px-4 py-3 font-log text-sm text-muted-foreground" role="status" data-testid="worker-down">
          {status.isError ? fmt(t.unreachable, { error: (status.error as Error).message }) : <WorkerDown />}
        </div>
      ) : null}

      <section className="grid gap-3 sm:grid-cols-2">
        <Link to="/calls/voice" className="grid gap-2 rounded-xl border border-border bg-card p-5 hover:border-border-strong" data-testid="voice-call-card">
          <span className="flex items-center gap-2 font-log text-xs text-muted-foreground"><Mic className="size-3.5" /> {t.voiceTag}</span>
          <b className="font-display text-3xl font-extrabold uppercase tracking-wide">{t.talkToMirli}</b>
          <span className="text-sm text-muted-foreground">{t.talkToMirliHint}</span>
        </Link>
        <Link to="/calls/new" className="grid gap-2 rounded-xl border border-dashed border-border-strong/60 bg-card p-5 hover:border-foreground" data-testid="new-character-card" data-tour="calls-new">
          <span className="flex items-center gap-2 font-log text-xs text-muted-foreground"><Plus className="size-3.5" /> {t.characterTag}</span>
          <b className="font-display text-3xl font-extrabold uppercase tracking-wide">{text.newCharacter}</b>
          <span className="text-sm text-muted-foreground">{t.newCharacterHint}</span>
        </Link>
      </section>

      <section className="grid gap-4" data-tour="calls-characters">
        <h2 className="font-medium">{t.characters}</h2>
        {chars.isLoading ? <p className="text-sm text-muted-foreground">{t.loading}</p> : chars.isError ? (
          <p className="text-sm text-danger">{fmt(t.charactersFailed, { error: (chars.error as Error).message })}</p>
        ) : (
          <CharacterGrid
            characters={chars.data ?? []}
            onPick={(c) => nav(`/calls/voice/${c.id}`)}
            newTo="/calls/new"
            actions={(c) => (
              <>
                <Button asChild variant="ghost" size="icon-sm" aria-label={fmt(t.voiceCall, { name: c.name })}><Link to={`/calls/voice/${c.id}`}><Phone /></Link></Button>
                <Button asChild variant="ghost" size="icon-sm" aria-label={fmt(t.edit, { name: c.name })}><Link to={`/calls/characters/${c.id}`}><Pencil /></Link></Button>
              </>
            )}
          />
        )}
      </section>

      <section className="grid gap-3">
        <h2 className="font-medium">{t.recent}</h2>
        <p className="text-sm text-muted-foreground">
          {history.data ? fmt(t.freeAndTalked, { time: clock(history.data.used_seconds) }) : t.free}
        </p>
        {history.data?.recent_calls.length ? (
          <table className="w-full text-sm">
            <thead className="font-log text-xs text-muted-foreground"><tr><th className="py-2 text-left font-normal">{t.when}</th><th className="text-left font-normal">{t.with}</th><th className="text-right font-normal">{t.length}</th></tr></thead>
            <tbody>
              {history.data.recent_calls.map((r) => (
                <tr key={r.call} className="border-t border-border" data-testid="recent-call">
                  <td className="py-2">{new Date(r.started * 1000).toLocaleString(appIntl())}</td>
                  <td>{r.character ? byId.get(r.character)?.name ?? r.character : "Mirli"}</td>
                  <td className="text-right font-log">{clock(r.seconds)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
      </section>
    </div>
  );
}

function ServiceLine({ loading, unreachable, voice, ready }: { loading: boolean; unreachable: boolean; voice: boolean; ready: boolean }) {
  const t = useText(callsText).home.worker;
  return (
    <div className="flex items-center gap-2 font-log text-xs text-muted-foreground" data-testid="call-service" data-tour="calls-status">
      <span className={cn("size-2 rounded-full", loading ? "bg-muted-foreground/40" : voice || ready ? "bg-ok" : "bg-danger")} />
      {loading ? t.loading : unreachable ? t.unknown : voice ? t.running : ready ? t.ready : t.down}
    </div>
  );
}
