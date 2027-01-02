/**
 * Export sounds with a preset: pick a target, adjust it, save it as your own.
 *
 * One dialog for one sound (a row's menu, the studio's finished mixdown) and
 * for many (the Library's Export button); with many it also lists them, all
 * ticked. Editing any setting leaves the preset behind and exports what the
 * form says, which is what the "edited" state is.
 */

import { useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { count, getText, useText } from "@/i18n/app";
import { exportText } from "@/i18n/en/app/export";
import { sharedText } from "@/i18n/en/app/shared";
import { fmt } from "@/i18n/format";
import { RichPicker } from "@/components/rich-picker";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDuration } from "@/lib/format";
import { DownloadIcon, FolderOpenIcon, Loader2Icon } from "@/lib/icons";
import { useCan } from "@/lib/queries";
import {
  EXPORT_ENGINES,
  soundExportApi,
  useDeletePreset,
  useExportPresets,
  useSavePreset,
  type ExportEngine,
  type ExportFormat,
  type ExportPreset,
  type NameCase,
  type PresetSettings,
  type SoundExport,
} from "@/lib/sound-export";
import type { Sound } from "@/lib/api";

type Option<T> = { value: T; label: string };

const FORMATS: Option<ExportFormat>[] = [
  { value: "wav", label: "WAV" },
  { value: "ogg", label: "OGG Vorbis" },
  { value: "opus", label: "Opus" },
  { value: "mp3", label: "MP3" },
];
const RATES: Option<PresetSettings["sample_rate"]>[] = [
  { value: 22050, label: "22.05 kHz" },
  { value: 44100, label: "44.1 kHz" },
  { value: 48000, label: "48 kHz" },
];
const depths = (): Option<PresetSettings["bit_depth"]>[] =>
  ([16, 24] as const).map((bits) => ({ value: bits, label: fmt(getText(exportText).dialog.bits, { bits }) }));
const channelOptions = (): Option<PresetSettings["channels"]>[] =>
  (["source", "mono", "stereo"] as const).map((value) => ({
    value,
    label: getText(exportText).dialog.channelOptions[value],
  }));
const cases = (): Option<NameCase>[] => [
  { value: "keep", label: getText(exportText).dialog.asNamed },
  { value: "snake", label: "snake_case" },
  { value: "kebab", label: "kebab-case" },
  { value: "pascal", label: "PascalCase" },
];

const labelOf = <T,>(options: Option<T>[], value: T): string => options.find((o) => o.value === value)?.label ?? "";

function summary(p: PresetSettings): string {
  return [
    labelOf(FORMATS, p.format),
    labelOf(RATES, p.sample_rate),
    ...(p.format === "wav" ? [labelOf(depths(), p.bit_depth)] : []),
    ...(p.channels === "source" ? [] : [labelOf(channelOptions(), p.channels)]),
  ].join(" · ");
}

/** The server's rules for a naming pattern, checked while typing. */
function namingProblem(pattern: string): string | null {
  const t = getText(exportText).dialog;
  const tokens = [...pattern.matchAll(/\{([^{}]*)\}/g)].map((m) => m[1]!);
  const unknown = tokens.find((t) => !["name", "index", "id"].includes(t));
  if (unknown !== undefined) return fmt(t.unknownToken, { token: `{${unknown}}` });
  if (tokens.length === 0) return t.tokenNeeded;
  return /[<>:"/\\|?*]/.test(pattern) ? t.badCharacters : null;
}

function settingsOf(p: PresetSettings): PresetSettings {
  const { format, sample_rate, bit_depth, channels, peak_db, naming, name_case } = p;
  return { format, sample_rate, bit_depth, channels, peak_db, naming, name_case };
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid content-start gap-1">
      <span className="text-muted-foreground text-xs">{label}</span>
      {children}
    </div>
  );
}

function OptionPicker<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <Field label={label}>
      <RichPicker
        groups={[{ items: options }]}
        value={String(value)}
        onChange={(_, o) => onChange(o.value)}
        keyOf={(o) => String(o.value)}
        textOf={(o) => o.label}
        renderItem={(o) => <span className="block truncate text-sm">{o.label}</span>}
        placeholder={label}
        ariaLabel={label}
      />
    </Field>
  );
}

const presetText = (p: ExportPreset): string => `${p.name} ${summary(p)}`;

const ENGINE_NAMES: Record<ExportEngine, string> = { godot: "Godot", unity: "Unity", unreal: "Unreal" };

/** The engine a built-in preset is for. */
const engineOf = (presetId: string): ExportEngine | null =>
  EXPORT_ENGINES.find((e) => presetId === e || presetId === `${e}-music`) ?? null;

export function PresetPicker({
  presets,
  value,
  onChange,
  edits = null,
}: {
  presets: ExportPreset[];
  value: string | null;
  onChange: (id: string) => void;
  /** The settings in use when they are no longer the preset's. */
  edits?: PresetSettings | null;
}) {
  const t = useText(exportText).dialog;
  const groups = useMemo(
    () =>
      [
        { label: t.presets, items: presets.filter((p) => p.built_in) },
        { label: t.yours, items: presets.filter((p) => !p.built_in) },
      ].filter((g) => g.items.length > 0),
    [presets, t],
  );
  return (
    <RichPicker
      groups={groups}
      value={value}
      onChange={onChange}
      keyOf={(p) => p.id}
      textOf={presetText}
      renderItem={(p) => (
        <span className="block min-w-0">
          <span className="block truncate text-sm font-medium">{p.name}</span>
          <span className="text-muted-foreground block truncate text-xs">{summary(p)}</span>
        </span>
      )}
      renderValue={(p) => (
        <span className="block min-w-0">
          <span className="block truncate text-sm font-medium">
            {p.name}
            {edits && <span className="text-muted-foreground font-normal"> · {t.edited}</span>}
          </span>
          <span className="text-muted-foreground block truncate text-xs">{summary(edits ?? p)}</span>
        </span>
      )}
      placeholder={t.preset}
      ariaLabel={t.preset}
    />
  );
}

export function SoundExportDialog({
  sounds,
  set,
  onClose,
}: {
  sounds: Sound[];
  /** Export as this variation set. */
  set?: { id: string; name: string };
  onClose: () => void;
}) {
  const t = useText(exportText).dialog;
  const shared = useText(sharedText);
  const can = useCan();
  const presets = useExportPresets();
  const save = useSavePreset();
  const remove = useDeletePreset();

  const [presetId, setPresetId] = useState("godot");
  const [engine, setEngine] = useState<ExportEngine | null>("godot");
  /** The form when it differs from the preset, or null when it doesn't. */
  const [edits, setEdits] = useState<PresetSettings | null>(null);
  const [peakText, setPeakText] = useState<string | null>(null);
  const [newName, setNewName] = useState<string | null>(null);
  const [picked, setPicked] = useState(() => new Set(sounds.map((s) => s.id)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<SoundExport | null>(null);

  const all = presets.data ?? [];
  const preset = all.find((p) => p.id === presetId) ?? all[0];
  const form = edits ?? (preset ? settingsOf(preset) : null);
  // A format's ffmpeg state, read off any preset that uses it; the server
  // still has the last word when the export runs.
  const unavailable = form ? (all.find((p) => p.format === form.format)?.problem ?? null) : null;
  const badName = form ? namingProblem(form.naming) : null;
  const message = error ?? badName ?? unavailable;

  const edit = (patch: Partial<PresetSettings>): void => {
    if (!form) return;
    const next = { ...form, ...patch };
    // The one rate Opus files come in.
    if (next.format === "opus") next.sample_rate = 48000;
    setEdits(next);
    setError(null);
  };

  const choose = (id: string): void => {
    setPresetId(id);
    // Your own preset says nothing about an engine, so the choice stands.
    if (all.some((p) => p.id === id && p.built_in)) setEngine(engineOf(id));
    setEdits(null);
    setPeakText(null);
    setNewName(null);
    setError(null);
  };

  const fail = (e: unknown): void => setError(e instanceof Error ? e.message : String(e));

  const savePreset = async (id: string | null, name: string): Promise<void> => {
    if (!form || !name.trim()) return;
    try {
      const saved = await save.mutateAsync({ id, name: name.trim(), settings: form });
      choose(saved.id);
      toast.success(fmt(t.saved, { name: saved.name }));
    } catch (e) {
      fail(e);
    }
  };

  const deletePreset = async (): Promise<void> => {
    try {
      await remove.mutateAsync(presetId);
      choose("godot");
    } catch (e) {
      fail(e);
    }
  };

  const ids = sounds.filter((s) => picked.has(s.id)).map((s) => s.id);
  const run = async (): Promise<void> => {
    if (!form || !preset) return;
    setBusy(true);
    setError(null);
    try {
      setDone(
        await soundExportApi.run(
          ids,
          edits ? { settings: edits } : { preset_id: preset.id },
          set && { set_id: set.id, engine },
        ),
      );
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const files = done?.manifest.sounds ?? [];
  const helpers = done?.manifest.helpers ?? [];
  const single = files.length === 1 && !helpers.length ? files[0]!.file : undefined;
  const url = done && soundExportApi.downloadUrl(done.id, single);

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className="grid-cols-[minmax(0,1fr)] max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{done ? t.exported : t.export}</DialogTitle>
          <DialogDescription className="truncate pr-6">
            {done
              ? done.folder
              : set
                ? set.name
              : sounds.length === 1
                ? sounds[0]!.name
                : count(t.picked, ids.length, { total: sounds.length })}
          </DialogDescription>
        </DialogHeader>

        {done ? (
          <>
            <ul aria-label={t.files} className="border-border max-h-64 overflow-y-auto rounded-md border p-1">
              {files.map((f) => (
                <li key={f.file} className="flex items-center gap-2 px-2 py-1 text-sm">
                  <span className="min-w-0 flex-1 truncate">{f.file}</span>
                  <span className="readout text-muted-foreground">{formatDuration(f.duration_s)}</span>
                </li>
              ))}
              {[...helpers, "manifest.json"].map((f) => (
                <li key={f} className="text-muted-foreground truncate px-2 py-1 text-sm">
                  {f}
                </li>
              ))}
            </ul>
            {/* What is left to set in the engine: see `engineNotes` on the server. */}
            {done.manifest.set?.engine === "godot" && done.manifest.set.volume_db > 0 && (
              <p className="text-muted-foreground text-sm">{fmt(t.godotVolume, { amount: done.manifest.set.volume_db })}</p>
            )}
            {done.manifest.set?.engine === "unreal" && (
              <ul className="text-muted-foreground text-sm empty:hidden">
                {(done.manifest.set.pitch_semitones > 0 || done.manifest.set.volume_db > 0) && <li>{t.unrealVariation}</li>}
                {done.manifest.set.mode === "sequence" && <li>{t.unrealOrder}</li>}
              </ul>
            )}
            <DialogFooter>
              {url && (
                <Button variant="outline" asChild>
                  <a href={url} download>
                    <DownloadIcon />
                    {single ? t.download : t.downloadZip}
                  </a>
                </Button>
              )}
              {can.reveal && (
                <Button onClick={() => void soundExportApi.reveal(done.id).catch(() => toast.error(t.openFolderFailed))}>
                  <FolderOpenIcon />
                  {t.openFolder}
                </Button>
              )}
            </DialogFooter>
          </>
        ) : !form || !preset ? (
          presets.isError ? (
            <p role="alert" className="text-destructive">
              {presets.error.message}
            </p>
          ) : (
            <Skeleton className="h-56 w-full" />
          )
        ) : (
          <>
            <PresetPicker presets={all} value={preset.id} onChange={choose} edits={edits} />

            {set && (
              <OptionPicker
                label={t.playbackFile}
                options={[
                  ...EXPORT_ENGINES.map((e) => ({ value: e as ExportEngine | "none", label: ENGINE_NAMES[e] })),
                  { value: "none", label: t.noPlaybackFile },
                ]}
                value={engine ?? "none"}
                onChange={(e) => setEngine(e === "none" ? null : e)}
              />
            )}

            <div className="grid grid-cols-2 gap-3">
              <OptionPicker label={t.format} options={FORMATS} value={form.format} onChange={(format) => edit({ format })} />
              <OptionPicker
                label={t.sampleRate}
                options={form.format === "opus" ? RATES.filter((r) => r.value === 48000) : RATES}
                value={form.sample_rate}
                onChange={(sample_rate) => edit({ sample_rate })}
              />
              {form.format === "wav" && (
                <OptionPicker
                  label={t.bitDepth}
                  options={depths()}
                  value={form.bit_depth}
                  onChange={(bit_depth) => edit({ bit_depth })}
                />
              )}
              <OptionPicker
                label={t.channels}
                options={channelOptions()}
                value={form.channels}
                onChange={(channels) => edit({ channels })}
              />
              <Field label={t.peakCeiling}>
                <Input
                  aria-label={t.peakCeiling}
                  inputMode="decimal"
                  placeholder={t.off}
                  value={peakText ?? (form.peak_db === null ? "" : String(form.peak_db))}
                  onChange={(e) => setPeakText(e.target.value)}
                  onBlur={() => {
                    if (peakText === null) return;
                    const text = peakText.trim();
                    const db = Number(text);
                    if (text === "") edit({ peak_db: null });
                    else if (Number.isFinite(db)) edit({ peak_db: Math.max(-24, Math.min(0, db)) });
                    setPeakText(null);
                  }}
                />
              </Field>
              <OptionPicker
                label={t.nameStyle}
                options={cases()}
                value={form.name_case}
                onChange={(name_case) => edit({ name_case })}
              />
              <Field label={t.fileName}>
                <Input
                  aria-label={t.fileNamePattern}
                  value={form.naming}
                  maxLength={100}
                  onChange={(e) => edit({ naming: e.target.value })}
                />
              </Field>
            </div>

            {newName !== null ? (
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  void savePreset(null, newName);
                }}
              >
                <Input
                  autoFocus
                  aria-label={t.presetName}
                  placeholder={t.presetName}
                  maxLength={60}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
                <Button type="submit" variant="outline" disabled={!newName.trim() || badName !== null || save.isPending}>
                  {shared.save}
                </Button>
                <Button type="button" variant="ghost" onClick={() => setNewName(null)}>
                  {shared.cancel}
                </Button>
              </form>
            ) : (
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => setNewName("")}>
                  {t.saveAsPreset}
                </Button>
                {!preset.built_in && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!edits || badName !== null || save.isPending}
                      onClick={() => void savePreset(preset.id, preset.name)}
                    >
                      {t.updatePreset}
                    </Button>
                    <Button size="sm" variant="ghost" disabled={remove.isPending} onClick={() => void deletePreset()}>
                      {t.deletePreset}
                    </Button>
                  </>
                )}
              </div>
            )}

            {sounds.length > 1 && (
              <div className="grid gap-1.5">
                <div className="flex items-center gap-1">
                  <span className="text-muted-foreground mr-auto text-xs">{t.sounds}</span>
                  <Button size="xs" variant="ghost" onClick={() => setPicked(new Set(sounds.map((s) => s.id)))}>
                    {t.all}
                  </Button>
                  <Button size="xs" variant="ghost" onClick={() => setPicked(new Set())}>
                    {t.none}
                  </Button>
                </div>
                <ul aria-label={t.soundsToExport} className="border-border max-h-44 overflow-y-auto rounded-md border p-1">
                  {sounds.map((s) => (
                    <li key={s.id}>
                      <label className="hover:bg-muted flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-sm">
                        <input
                          type="checkbox"
                          className="accent-primary size-3.5"
                          checked={picked.has(s.id)}
                          onChange={(e) => {
                            const next = new Set(picked);
                            if (e.target.checked) next.add(s.id);
                            else next.delete(s.id);
                            setPicked(next);
                          }}
                        />
                        <span className="min-w-0 flex-1 truncate">{s.name}</span>
                        <span className="readout text-muted-foreground">{formatDuration(s.duration_s)}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {message && (
              <p role="alert" className="text-destructive break-words">
                {message}
              </p>
            )}

            <DialogFooter>
              <Button disabled={busy || ids.length === 0 || badName !== null || unavailable !== null} onClick={() => void run()}>
                {busy ? <Loader2Icon className="animate-spin" /> : <DownloadIcon />}
                {sounds.length === 1 ? t.export : count(t.exportCount, ids.length)}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
