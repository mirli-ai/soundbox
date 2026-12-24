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
  soundExportApi,
  useDeletePreset,
  useExportPresets,
  useSavePreset,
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
const DEPTHS: Option<PresetSettings["bit_depth"]>[] = [
  { value: 16, label: "16-bit" },
  { value: 24, label: "24-bit" },
];
const CHANNELS: Option<PresetSettings["channels"]>[] = [
  { value: "source", label: "Original channels" },
  { value: "mono", label: "Mono" },
  { value: "stereo", label: "Stereo" },
];
const CASES: Option<NameCase>[] = [
  { value: "keep", label: "As named" },
  { value: "snake", label: "snake_case" },
  { value: "kebab", label: "kebab-case" },
  { value: "pascal", label: "PascalCase" },
];

const labelOf = <T,>(options: Option<T>[], value: T): string => options.find((o) => o.value === value)?.label ?? "";

function summary(p: PresetSettings): string {
  return [
    labelOf(FORMATS, p.format),
    labelOf(RATES, p.sample_rate),
    ...(p.format === "wav" ? [labelOf(DEPTHS, p.bit_depth)] : []),
    ...(p.channels === "source" ? [] : [labelOf(CHANNELS, p.channels)]),
  ].join(" · ");
}

/** The server's rules for a naming pattern, checked while typing. */
function namingProblem(pattern: string): string | null {
  const tokens = [...pattern.matchAll(/\{([^{}]*)\}/g)].map((m) => m[1]!);
  const unknown = tokens.find((t) => !["name", "index", "id"].includes(t));
  if (unknown !== undefined) return `Unknown naming token {${unknown}}`;
  if (tokens.length === 0) return "The file name needs {name}, {index} or {id}";
  return /[<>:"/\\|?*]/.test(pattern) ? 'A file name can\'t contain < > : " / \\ | ? or *' : null;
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

export function SoundExportDialog({ sounds, onClose }: { sounds: Sound[]; onClose: () => void }) {
  const can = useCan();
  const presets = useExportPresets();
  const save = useSavePreset();
  const remove = useDeletePreset();

  const [presetId, setPresetId] = useState("godot");
  /** The form when it differs from the preset, or null when it doesn't. */
  const [edits, setEdits] = useState<PresetSettings | null>(null);
  const [peakText, setPeakText] = useState<string | null>(null);
  const [newName, setNewName] = useState<string | null>(null);
  const [picked, setPicked] = useState(() => new Set(sounds.map((s) => s.id)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<SoundExport | null>(null);

  const groups = useMemo(() => {
    const all = presets.data ?? [];
    return [
      { label: "Presets", items: all.filter((p) => p.built_in) },
      { label: "Yours", items: all.filter((p) => !p.built_in) },
    ].filter((g) => g.items.length > 0);
  }, [presets.data]);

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
      toast.success(`Saved ${saved.name}`);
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
      setDone(await soundExportApi.run(ids, edits ? { settings: edits } : { preset_id: preset.id }));
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const files = done?.manifest.sounds ?? [];
  const single = files.length === 1 ? files[0]!.file : undefined;
  const url = done && soundExportApi.downloadUrl(done.id, single);

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{done ? "Exported" : "Export"}</DialogTitle>
          <DialogDescription className="truncate pr-6">
            {done
              ? done.folder
              : sounds.length === 1
                ? sounds[0]!.name
                : `${ids.length} of ${sounds.length} sounds`}
          </DialogDescription>
        </DialogHeader>

        {done ? (
          <>
            <ul aria-label="Files" className="border-border max-h-64 overflow-y-auto rounded-md border p-1">
              {files.map((f) => (
                <li key={f.file} className="flex items-center gap-2 px-2 py-1 text-sm">
                  <span className="min-w-0 flex-1 truncate">{f.file}</span>
                  <span className="readout text-muted-foreground">{formatDuration(f.duration_s)}</span>
                </li>
              ))}
              <li className="text-muted-foreground px-2 py-1 text-sm">manifest.json</li>
            </ul>
            <DialogFooter>
              {url && (
                <Button variant="outline" asChild>
                  <a href={url} download>
                    <DownloadIcon />
                    {single ? "Download" : "Download ZIP"}
                  </a>
                </Button>
              )}
              {can.reveal && (
                <Button onClick={() => void soundExportApi.reveal(done.id).catch(() => toast.error("Could not open the folder"))}>
                  <FolderOpenIcon />
                  Open folder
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
            <RichPicker
              groups={groups}
              value={preset.id}
              onChange={choose}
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
                    {edits && <span className="text-muted-foreground font-normal"> · edited</span>}
                  </span>
                  <span className="text-muted-foreground block truncate text-xs">{summary(form)}</span>
                </span>
              )}
              placeholder="Preset"
              ariaLabel="Preset"
            />

            <div className="grid grid-cols-2 gap-3">
              <OptionPicker label="Format" options={FORMATS} value={form.format} onChange={(format) => edit({ format })} />
              <OptionPicker
                label="Sample rate"
                options={form.format === "opus" ? RATES.filter((r) => r.value === 48000) : RATES}
                value={form.sample_rate}
                onChange={(sample_rate) => edit({ sample_rate })}
              />
              {form.format === "wav" && (
                <OptionPicker
                  label="Bit depth"
                  options={DEPTHS}
                  value={form.bit_depth}
                  onChange={(bit_depth) => edit({ bit_depth })}
                />
              )}
              <OptionPicker
                label="Channels"
                options={CHANNELS}
                value={form.channels}
                onChange={(channels) => edit({ channels })}
              />
              <Field label="Peak ceiling (dBTP)">
                <Input
                  aria-label="Peak ceiling (dBTP)"
                  inputMode="decimal"
                  placeholder="Off"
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
                label="Name style"
                options={CASES}
                value={form.name_case}
                onChange={(name_case) => edit({ name_case })}
              />
              <Field label="File name: {name} {index} {id}">
                <Input
                  aria-label="File name pattern"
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
                  aria-label="Preset name"
                  placeholder="Preset name"
                  maxLength={60}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
                <Button type="submit" variant="outline" disabled={!newName.trim() || badName !== null || save.isPending}>
                  Save
                </Button>
                <Button type="button" variant="ghost" onClick={() => setNewName(null)}>
                  Cancel
                </Button>
              </form>
            ) : (
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => setNewName("")}>
                  Save as preset
                </Button>
                {!preset.built_in && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!edits || badName !== null || save.isPending}
                      onClick={() => void savePreset(preset.id, preset.name)}
                    >
                      Update preset
                    </Button>
                    <Button size="sm" variant="ghost" disabled={remove.isPending} onClick={() => void deletePreset()}>
                      Delete preset
                    </Button>
                  </>
                )}
              </div>
            )}

            {sounds.length > 1 && (
              <div className="grid gap-1.5">
                <div className="flex items-center gap-1">
                  <span className="text-muted-foreground mr-auto text-xs">Sounds</span>
                  <Button size="xs" variant="ghost" onClick={() => setPicked(new Set(sounds.map((s) => s.id)))}>
                    All
                  </Button>
                  <Button size="xs" variant="ghost" onClick={() => setPicked(new Set())}>
                    None
                  </Button>
                </div>
                <ul aria-label="Sounds to export" className="border-border max-h-44 overflow-y-auto rounded-md border p-1">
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
                {sounds.length === 1 ? "Export" : `Export ${ids.length} sound${ids.length === 1 ? "" : "s"}`}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
