/**
 * Make a call voice from one of your preset voices (a model's own voice, e.g. Kokoro's): the preset reads a
 * script you write, you listen, and the clip is saved as a clone voice. The call worker clones every voice
 * from a clip, so this is how a preset gets onto a call. The clip carries the delivery, not just the timbre:
 * write the script the way the character talks.
 *
 * Built only from Mirli's own APIs: speak (a job), then "make a voice from this sound".
 */
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, RotateCcw, Wand2 } from "@/lib/icons";
import { useEffect, useMemo, useRef, useState } from "react";

import { getText, useText } from "@/i18n/app";
import { callsText } from "@/i18n/en/app/calls";
import { fmt } from "@/i18n/format";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { api, type Sound } from "@/lib/api";
import { qk, useVoices } from "@/lib/queries";

import { callKeys } from "../queries";

/** The call worker reads the first 12 s of a clip (CALL_VOICE_MAX_S on the server); aim a little under. */
const MAX_S = 12;
/** Speech runs at about 2.5 words a second. */
const secondsFor = (text: string) => text.trim().split(/\s+/).filter(Boolean).length / 2.5;

const DEFAULT_SCRIPT =
  "Oh, hello there! It's so nice to hear from you. I was just putting the kettle on. So tell me, how has your day been? Anything good happen?";

/** "Rosa voice", or "Call voice" with nobody to name it after. */
const voiceNameFor = (name: string | undefined) => {
  const t = getText(callsText).makeVoice;
  return name ? fmt(t.voiceName, { name }) : t.voiceNameDefault;
};

type Phase = { at: "write" } | { at: "reading"; progress: number } | { at: "listen"; sound: Sound } | { at: "saving"; sound: Sound };

export function MakeCallVoice({ name, onMade }: { name: string; onMade: (voiceId: string) => void }) {
  const t = useText(callsText).makeVoice;
  const [open, setOpen] = useState(false);
  const { data: voices } = useVoices();
  const presets = useMemo(() => (voices ?? []).filter((v) => v.kind === "builtin" && v.model_id), [voices]);
  const [presetId, setPresetId] = useState("");
  const [script, setScript] = useState(DEFAULT_SCRIPT);
  const [voiceName, setVoiceName] = useState("");
  const [phase, setPhase] = useState<Phase>({ at: "write" });
  const [err, setErr] = useState<string | null>(null);
  const unsub = useRef<(() => void) | null>(null);
  const qc = useQueryClient();

  const preset = presets.find((p) => p.id === presetId) ?? presets[0];
  useEffect(() => () => unsub.current?.(), []);
  /** Opening names the voice after the character, fresh each time. */
  const openDialog = () => {
    setVoiceName(voiceNameFor(name.trim() || preset?.name));
    setOpen(true);
  };

  const secs = secondsFor(script);
  const busy = phase.at === "reading" || phase.at === "saving";

  const read = async () => {
    if (!preset?.model_id || !script.trim()) return;
    setErr(null);
    setPhase({ at: "reading", progress: 0 });
    try {
      const { job_id } = await api.speak({
        model: preset.model_id,
        lines: [{ voice_id: preset.id, text: script.trim() }],
        name: `${voiceName.trim() || "Call voice"} (reference)`,
        tags: ["call-voice"],
      });
      unsub.current?.();
      unsub.current = api.subscribeJob(
        job_id,
        async (job) => {
          if (job.status === "done") {
            const id = job.result?.sounds?.[0];
            if (!id) return fail(t.noSound);
            try {
              setPhase({ at: "listen", sound: await api.getSound(id) });
            } catch (e) {
              fail(e);
            }
          } else if (job.status === "error" || job.status === "cancelled") {
            fail(job.error ?? t.notFinished);
          } else {
            setPhase({ at: "reading", progress: job.progress ?? 0 });
          }
        },
        (e) => fail(e),
      );
    } catch (e) {
      fail(e);
    }
  };

  const fail = (e: unknown) => {
    setErr(e instanceof Error ? e.message : String(e));
    setPhase({ at: "write" });
  };

  const save = async () => {
    if (phase.at !== "listen") return;
    const sound = phase.sound;
    setPhase({ at: "saving", sound });
    try {
      const v = await api.createVoice({
        name: voiceName.trim() || voiceNameFor(preset?.name),
        kind: "clone",
        source_sound_id: sound.id,
        reference_text: script.trim(),
        // English in every language: notes go into the portrait prompt and to the assistant.
        notes: `Made for calls from the preset voice ${preset?.name ?? ""}.`.trim(),
        tidy: true,
      });
      await Promise.all([qc.invalidateQueries({ queryKey: qk.voices }), qc.invalidateQueries({ queryKey: callKeys.voices })]);
      onMade(v.id);
      close();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
      setPhase({ at: "listen", sound });
    }
  };

  const close = () => {
    unsub.current?.();
    unsub.current = null;
    setOpen(false);
    setPhase({ at: "write" });
    setErr(null);
  };

  return (
    <>
      <Button variant="outline" size="sm" className="h-auto min-h-7 w-fit max-w-full text-left whitespace-normal" onClick={openDialog} data-testid="make-call-voice">
        <Wand2 /> {t.open}
      </Button>
      <Dialog open={open} onOpenChange={(o) => (o ? openDialog() : busy ? null : close())}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t.title}</DialogTitle>
            <DialogDescription>
              {name.trim() ? fmt(t.intro, { name: name.trim() }) : t.introNoName}
            </DialogDescription>
          </DialogHeader>

          {presets.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t.empty}
            </p>
          ) : (
            <div className="grid gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="cv-preset">{t.preset}</Label>
                <Select value={preset?.id ?? ""} onValueChange={setPresetId} disabled={busy}>
                  <SelectTrigger id="cv-preset" data-testid="preset-voice"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {presets.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="cv-script">{t.script}</Label>
                <Textarea id="cv-script" rows={5} value={script} disabled={busy}
                  onChange={(e) => { setScript(e.target.value); if (phase.at === "listen") setPhase({ at: "write" }); }} />
                <p className={secs > MAX_S ? "text-xs text-danger" : "text-xs text-muted-foreground"}>
                  {fmt(t.length, { seconds: Math.round(secs), max: MAX_S })}
                </p>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="cv-name">{t.saveAs}</Label>
                <Input id="cv-name" value={voiceName} disabled={busy} onChange={(e) => setVoiceName(e.target.value)} />
              </div>
              {phase.at === "listen" || phase.at === "saving" ? (
                <audio controls autoPlay src={phase.sound.file} className="w-full" data-testid="call-voice-preview" />
              ) : null}
              {err ? <p className="text-sm text-danger" role="alert">{err}</p> : null}
            </div>
          )}

          <DialogFooter>
            {phase.at === "listen" || phase.at === "saving" ? (
              <>
                <Button variant="outline" onClick={() => void read()} disabled={busy}><RotateCcw /> {t.readAgain}</Button>
                <Button onClick={() => void save()} disabled={busy} data-testid="save-call-voice">
                  {phase.at === "saving" ? <Loader2 className="animate-spin" /> : null} {t.use}
                </Button>
              </>
            ) : (
              <Button onClick={() => void read()} disabled={busy || !preset || !script.trim()} data-testid="read-call-voice">
                {phase.at === "reading" ? <><Loader2 className="animate-spin" /> {fmt(t.reading, { percent: Math.round(phase.progress * 100) })}</> : t.read}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
