/**
 * `/voice/new/describe`: a voice from words. Describe it, hear a few takes of
 * one line, and save the one you like. A saved take is an ordinary clone with
 * the take as its clip, so everything that works on a clone works on it.
 *
 * Takes are not in the library. The server drops one after an hour unused;
 * leaving this page drops them at once, and cancels a run still going.
 */

import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { count, useText } from "@/i18n/app";
import { voicesText } from "@/i18n/en/app/voices";
import { fmt, rich } from "@/i18n/format";

import { PageHeading } from "@/components/page-heading";
import { LicenseChip } from "@/components/license-badge";
import { RichPicker } from "@/components/rich-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { JobResult, isReady } from "@/components/voice-shared";
import { useJobStream } from "@/hooks/use-job-stream";
import { api, type Model, type VoiceDesignTake } from "@/lib/api";
import { useDesignVoice, useModels, useSaveDesignedVoice } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { BackLink } from "@/routes/voice-create";

const TAKES = 3;
/** The server keeps this many unsaved takes (server/src/voices/design.ts). */
const MAX_TAKES = 30;

/** `<models>` in a message: a link to the Models page. */
const modelsLink = {
  models: (c: string) => (
    <Link to="/models" className="text-foreground underline underline-offset-4">
      {c}
    </Link>
  ),
};

function ModelPicker({
  label,
  models,
  value,
  onChange,
}: {
  label: string;
  models: Model[];
  value: string;
  onChange: (id: string) => void;
}) {
  const t = useText(voicesText);
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <RichPicker
        ariaLabel={label}
        groups={[{ items: models }]}
        value={value}
        onChange={onChange}
        keyOf={(m) => m.id}
        textOf={(m) => `${m.name} ${m.vendor}`}
        renderItem={(m) => (
          <span className="flex min-w-0 flex-1 items-center gap-2">
            <span className="min-w-0 flex-1 truncate text-sm">{m.name}</span>
            <LicenseChip license={m.license} className="shrink-0" />
          </span>
        )}
        placeholder={t.pickModel}
      />
    </div>
  );
}

export function VoiceDesignPage() {
  const words = useText(voicesText);
  const t = words.design;
  const navigate = useNavigate();
  const models = useModels();
  const ready = (models.data ?? []).filter((m) => m.task === "tts" && isReady(m));
  const designers = ready.filter((m) => m.voice_design);
  const cloners = ready.filter((m) => m.supports.voice_reference && !m.metered);

  const design = useDesignVoice();
  const save = useSaveDesignedVoice();

  const [description, setDescription] = useState("");
  const [line, setLine] = useState<string | null>(null);
  const [modelId, setModelId] = useState("");
  const [jobId, setJobId] = useState<string | null>(null);
  const [takes, setTakes] = useState<(VoiceDesignTake & { n: number })[]>([]);
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [speakerId, setSpeakerId] = useState("");

  const model =
    designers.find((m) => m.id === modelId) ?? designers.find((m) => m.status === "loaded") ?? designers[0];
  const text = line ?? model?.voice_design?.sample_text ?? "";
  const { job, active } = useJobStream(jobId);
  const running = design.isPending || active;

  // A finished run's takes join the ones already here, newest first.
  const counted = useRef(0);
  const added = useRef<string | null>(null);
  useEffect(() => {
    if (job?.status !== "done" || added.current === job.id) return;
    added.current = job.id;
    const made = (job.result?.takes ?? []) as VoiceDesignTake[];
    const labelled = made.map((t) => ({ ...t, n: ++counted.current }));
    const oldest = counted.current - MAX_TAKES;
    setTakes((all) => [...labelled, ...all].filter((t) => t.n > oldest));
  }, [job]);

  // Leaving the page drops what was not saved.
  const open = useRef({ takes, jobId: active ? jobId : null });
  open.current = { takes, jobId: active ? jobId : null };
  const left = useRef(false);
  useEffect(() => {
    left.current = false;
    return () => {
      left.current = true;
      if (open.current.jobId) void api.cancelJob(open.current.jobId).catch(() => {});
      for (const t of open.current.takes) void api.deleteDesignTake(t.id).catch(() => {});
    };
  }, []);

  const chosen = takes.find((t) => t.id === chosenId);
  // Worth showing only when it tells the takes apart.
  const mixed = new Set(takes.map((take) => take.description)).size > 1;
  // A designer that cannot read from a clip needs another model to speak for
  // it; its own family sounds closest to the take.
  const designer = ready.find((m) => m.id === chosen?.model);
  const needsSpeaker = !!designer && !designer.supports.voice_reference;
  const speaker =
    cloners.find((m) => m.id === speakerId) ?? cloners.find((m) => m.family === designer?.family) ?? cloners[0];

  const generate = () =>
    model &&
    // A callback passed to mutate() is skipped once the page is left; this isn't.
    void design
      .mutateAsync({ model: model.id, description: description.trim(), text: text.trim() || null, count: TAKES })
      .then(
        ({ job_id }) => {
          if (left.current) void api.cancelJob(job_id).catch(() => {});
          else setJobId(job_id);
        },
        () => {}, // the hook shows the error
      );

  const keep = () =>
    chosen &&
    save.mutate(
      { takeId: chosen.id, name: name.trim(), modelId: needsSpeaker ? speaker?.id : null },
      {
        onSuccess: () => {
          open.current.takes = open.current.takes.filter((t) => t.id !== chosen.id);
          navigate("/voice/lab");
        },
      },
    );

  return (
    <div className="space-y-5">
      <div>
        <BackLink />
        <PageHeading className="mt-2" title={t.title} />
      </div>

      <div className="bg-card border-border max-w-xl space-y-4 rounded-xl border p-5">
        {models.isLoading ? null : designers.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            {rich(t.noModel, modelsLink)}
          </p>
        ) : (
          <>
            <div className="space-y-1.5" data-tour="voice-description">
              <Label htmlFor="design-description">{t.description}</Label>
              <Textarea
                id="design-description"
                value={description}
                maxLength={500}
                rows={3}
                // Left in English: an example of what the model is sent.
                placeholder="An old man, low and gravelly, unhurried"
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="space-y-1.5" data-tour="voice-line">
              <Label htmlFor="design-line">{t.sampleLine}</Label>
              <Textarea
                id="design-line"
                value={text}
                maxLength={600}
                rows={3}
                onChange={(e) => setLine(e.target.value)}
              />
            </div>
            <ModelPicker label={words.model} models={designers} value={model?.id ?? ""} onChange={setModelId} />
            <div className="flex justify-end">
              <Button data-tour="voice-generate" disabled={!description.trim() || running} onClick={generate}>
                {running ? t.generating : count(t.generate, TAKES)}
              </Button>
            </div>
          </>
        )}
      </div>

      {job && job.status !== "done" && (
        <div className="max-w-xl">
          <JobResult job={job} />
        </div>
      )}

      {takes.length > 0 && (
        <div className="bg-card border-border max-w-xl space-y-4 rounded-xl border p-5">
          <ul className="space-y-3" role="radiogroup" aria-label={t.takes}>
            {takes.map((item) => (
              <li
                key={item.id}
                className={cn(
                  "space-y-2 rounded-lg border p-3",
                  item.id === chosenId ? "border-foreground" : "border-border",
                )}
              >
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="design-take"
                    className="accent-foreground size-4 shrink-0"
                    checked={item.id === chosenId}
                    onChange={() => setChosenId(item.id)}
                  />
                  <span className="shrink-0 text-sm font-medium">{fmt(t.take, { n: item.n })}</span>
                  <span
                    className="text-muted-foreground min-w-0 flex-1 truncate text-sm"
                    title={mixed ? item.description : undefined}
                  >
                    {mixed ? item.description : null}
                  </span>
                  <span className="readout text-muted-foreground text-xs">{item.duration_s.toFixed(1)}s</span>
                </label>
                <audio
                  src={item.file}
                  controls
                  preload="metadata"
                  aria-label={fmt(t.take, { n: item.n })}
                  className="h-8 w-full"
                  onPlay={(e) => {
                    for (const other of document.querySelectorAll("audio"))
                      if (other !== e.currentTarget) other.pause();
                  }}
                />
              </li>
            ))}
          </ul>
          <div className="space-y-1.5">
            <Label htmlFor="design-name">{words.name}</Label>
            <Input
              id="design-name"
              value={name}
              maxLength={120}
              placeholder={words.namePlaceholder}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          {needsSpeaker &&
            (speaker ? (
              <ModelPicker label={t.speaksWith} models={cloners} value={speaker.id} onChange={setSpeakerId} />
            ) : (
              <p className="text-muted-foreground text-sm">
                {rich(t.needsCloner, modelsLink, { model: designer.name })}
              </p>
            ))}
          <div className="flex justify-end">
            <Button
              disabled={!chosen || !name.trim() || (needsSpeaker && !speaker) || save.isPending}
              onClick={keep}
            >
              {save.isPending ? words.saving : words.saveVoice}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
