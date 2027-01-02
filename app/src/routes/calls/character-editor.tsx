import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ImagePlus, Loader2, Phone, Sparkles, Trash2, X } from "@/lib/icons";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { useText } from "@/i18n/app";
import { callsText } from "@/i18n/en/app/calls";
import { fmt, rich } from "@/i18n/format";
import { sharedText } from "@/i18n/en/app/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import { VoicePicker } from "@/calls/components/call-bits";
import { Portrait } from "@/calls/components/character-grid";
import { MakeCallVoice } from "@/calls/components/make-call-voice";
import { calls, CallApiError, fileToDataUrl } from "@/calls/live-client";
import { callKeys, useCharacter } from "@/calls/queries";

type PortraitSource = "none" | "upload" | "draw";

/**
 * Make or edit a character: name, persona, voice and an optional portrait
 * (uploaded, or drawn by Mirli's image engine from a description).
 */
export function CharacterEditorPage() {
  const text = useText(callsText);
  const t = text.editor;
  const shared = useText(sharedText);
  const { characterId } = useParams();
  const editing = !!characterId;
  const existing = useCharacter(characterId ?? "");
  const c = existing.data;
  const nav = useNavigate();
  const qc = useQueryClient();

  const [name, setName] = useState("");
  const [persona, setPersona] = useState("");
  const [voice, setVoice] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("");
  const [source, setSource] = useState<PortraitSource>("none");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const loaded = useRef(false);

  useEffect(() => {
    if (!c || loaded.current) return;
    loaded.current = true;
    setName(c.name); setPersona(c.persona); setVoice(c.voice_id ?? "");
  }, [c]);

  /** The portrait part of a save: an uploaded picture, a description to draw, or nothing. */
  function portraitBody(): { image?: string; prompt?: string } {
    if (source === "upload" && image) return { image };
    if (source === "draw" && prompt.trim()) return { prompt: prompt.trim() };
    return {};
  }

  async function save() {
    setErr(null); setSaved(false);
    if (!name.trim()) return setErr(t.nameMissing);
    if (source === "draw" && !prompt.trim()) return setErr(t.promptMissing);
    setBusy(true);
    try {
      if (editing) {
        await calls.updateCharacter(characterId!, { name, persona, voice_id: voice || null, ...portraitBody() });
        setSaved(true);
        setImage(null); setPrompt(""); setSource("none");
        await qc.invalidateQueries({ queryKey: callKeys.characters });
        await existing.refetch();
      } else {
        const made = await calls.createCharacter({ name, persona: persona.trim() || undefined, voice_id: voice || null, ...portraitBody() });
        await qc.invalidateQueries({ queryKey: callKeys.characters });
        nav(`/calls/characters/${made.id}`, { replace: true });
      }
    } catch (e) {
      setErr(e instanceof CallApiError || e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!c || !confirm(fmt(t.confirmDelete, { name: c.name }))) return;
    try {
      await calls.deleteCharacter(c.id);
      await qc.invalidateQueries({ queryKey: callKeys.characters });
      nav("/calls");
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  const current = c?.portrait_url ? `${c.portrait_url}?t=${existing.dataUpdatedAt}` : null;
  const shown = source === "upload" && image ? image : current;
  const drawing = source === "draw" && !!prompt.trim();

  return (
    <div className="grid max-w-4xl gap-8">
      <header className="flex flex-wrap items-center gap-3">
        <Button asChild variant="ghost" size="icon-sm" aria-label={text.backToCalls}><Link to="/calls"><ArrowLeft /></Link></Button>
        <div className="grid">
          <span className="font-log text-xs text-muted-foreground">{editing ? t.characterTag : t.newCharacterTag}</span>
          <h1 className="font-display text-4xl font-extrabold uppercase tracking-wide">{editing ? c?.name ?? "…" : text.newCharacter}</h1>
        </div>
        {c ? (
          <div className="ml-auto flex gap-2">
            <Button asChild><Link to={`/calls/voice/${c.id}`}><Phone /> {fmt(text.callName, { name: c.name })}</Link></Button>
          </div>
        ) : null}
      </header>
      {editing && existing.isError ? <p className="text-sm text-danger" role="alert">{fmt(t.loadFailed, { error: (existing.error as Error).message })}</p> : null}

      <section className="grid gap-6 md:grid-cols-[240px_1fr]">
        <div className="grid content-start gap-3">
          <div className="aspect-square overflow-hidden rounded-xl border border-border bg-muted">
            {drawing ? (
              <div className="grid size-full place-items-center p-4 text-center text-sm text-muted-foreground">{t.drawnOnSave}</div>
            ) : (
              <Portrait name={name || c?.name || "?"} url={shown} className="size-full text-8xl" />
            )}
          </div>
          <span className="text-sm font-medium">{rich(t.portraitOptional, { optional: (c) => <span className="font-normal text-muted-foreground">{c}</span> })}</span>
          <div className="inline-flex rounded-full border border-border p-0.5 text-sm" role="radiogroup" aria-label={t.portrait}>
            {(["none", "upload", "draw"] as const).map((s) => (
              <button key={s} type="button" role="radio" aria-checked={source === s} onClick={() => setSource(s)}
                className="flex-1 rounded-full px-3 py-1 aria-checked:bg-foreground aria-checked:text-background">
                {t.sources[s === "none" && current && editing ? "keep" : s]}
              </button>
            ))}
          </div>
          {source === "upload" ? (
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => file.current?.click()}><ImagePlus /> {image ? t.pickAnother : current ? t.replacePortrait : t.uploadPortrait}</Button>
              {image ? <Button variant="ghost" size="icon" aria-label={t.clearUpload} onClick={() => setImage(null)}><X /></Button> : null}
            </div>
          ) : source === "draw" ? (
            <Textarea aria-label={t.portraitPrompt} value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={4}
              placeholder={t.portraitPromptPlaceholder} />
          ) : null}
          <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" hidden data-testid="portrait-file"
            onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) setImage(await fileToDataUrl(f)); }} />
          <p className="text-xs text-muted-foreground">{t.portraitHint}</p>
        </div>

        <div className="grid content-start gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="ch-name">{t.name}</Label>
            <Input id="ch-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={t.namePlaceholder} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="ch-persona">{t.persona}</Label>
            <Textarea id="ch-persona" value={persona} onChange={(e) => setPersona(e.target.value)} rows={10}
              placeholder={editing ? "" : t.personaPlaceholder} />
            <p className="text-xs text-muted-foreground">{t.personaHint}</p>
          </div>
          <div className="grid gap-1.5">
            <Label>{t.voice}</Label>
            <VoicePicker value={voice} onChange={setVoice} className="w-fit" />
            <p className="text-xs text-muted-foreground">{t.voiceHint}</p>
            <MakeCallVoice name={name} onMade={setVoice} />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={() => void save()} disabled={busy} data-testid="save-character">
              {busy ? <Loader2 className="animate-spin" /> : drawing ? <Sparkles /> : null}
              {editing ? (drawing ? t.drawAndSave : shared.save) : drawing ? t.drawAndCreate : t.create}
            </Button>
            {saved ? <span className="text-sm text-ok">{t.saved}</span> : null}
            {err ? <span className="text-sm text-danger" role="alert">{err}</span> : null}
            {c && !c.builtin ? <Button variant="ghost" className="ml-auto text-danger" onClick={() => void remove()}><Trash2 /> {shared.delete}</Button> : null}
          </div>
        </div>
      </section>
    </div>
  );
}
