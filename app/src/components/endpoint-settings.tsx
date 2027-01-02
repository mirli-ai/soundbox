/**
 * The Endpoints panel on Settings — custom audio endpoints.
 *
 * For people who already run their models somewhere (LocalAI, a gateway, a
 * homelab box) and want Mirli to send requests there instead of
 * downloading a second copy of the weights. Each saved endpoint becomes one
 * model in the pickers, so everything after "pick a model" works unchanged.
 *
 * The body template is shown rather than hidden behind the preset. There is no
 * standard request shape for music or sound effects — two servers that both
 * expose `/v1/audio/music` disagree on the field names — so the preset is a
 * starting point and the template is the real setting. Test runs one short
 * render through the form as it stands, saved or not, which is how a wrong
 * field name shows up before a real generation fails on it.
 */

import { useState } from "react";
import { CheckCircle2Icon, EyeOffIcon, Loader2Icon, PencilIcon, PlusIcon, TrashIcon } from "@/lib/icons";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

import { count, useText } from "@/i18n/app";
import { settingsText } from "@/i18n/en/app/settings";
import { sharedText } from "@/i18n/en/app/shared";
import { fmt, rich } from "@/i18n/format";
import { errorMessage, type AudioEndpoint, type AudioEndpointInput, type EndpointPreset } from "@/lib/api";
import { useDeleteEndpoint, useEndpoints, useSaveEndpoint, useTestEndpoint } from "@/lib/queries";

/** Servers people run come first; billed services after, under their own label. */
const PRESET_GROUPS = [
  { hosted: false, id: "own" },
  { hosted: true, id: "hosted" },
] as const;

/** A form's worth of state. Strings for the number fields so a half-typed
 *  value doesn't snap back while the user is still typing it. */
interface Draft {
  id: string;
  name: string;
  task: AudioEndpoint["task"];
  url: string;
  apiKey: string;
  apiKeySet: boolean;
  apiKeyHeader: string;
  apiKeyPrefix: string;
  /** Not editable here, but carried through so a save keeps them. */
  headers: Record<string, string>;
  bodyTemplate: string;
  responsePath: string;
  pcmSampleRate: string;
  maxDurationS: string;
  voices: string;
  enabled: boolean;
}

const EMPTY_DRAFT: Draft = {
  id: "",
  name: "",
  task: "music",
  url: "",
  apiKey: "",
  apiKeySet: false,
  apiKeyHeader: "Authorization",
  apiKeyPrefix: "Bearer ",
  headers: {},
  bodyTemplate: '{\n  "prompt": "{{prompt}}",\n  "duration": {{duration}}\n}',
  responsePath: "",
  pcmSampleRate: "24000",
  maxDurationS: "30",
  voices: "",
  enabled: true,
};

function draftFrom(ep: AudioEndpoint): Draft {
  return {
    id: ep.id,
    name: ep.name,
    task: ep.task,
    url: ep.url,
    apiKey: "",
    apiKeySet: ep.api_key_set,
    apiKeyHeader: ep.api_key_header,
    apiKeyPrefix: ep.api_key_prefix,
    headers: ep.headers,
    bodyTemplate: ep.body_template,
    responsePath: ep.response_path,
    pcmSampleRate: String(ep.pcm_sample_rate),
    maxDurationS: String(ep.max_duration_s),
    voices: ep.voices.join(", "),
    enabled: ep.enabled,
  };
}

function inputFrom(d: Draft): AudioEndpointInput {
  return {
    name: d.name.trim(),
    task: d.task,
    url: d.url.trim(),
    // Blank means "keep the saved key" — undefined is how the API says that.
    api_key: d.apiKey.trim() ? d.apiKey.trim() : undefined,
    api_key_header: d.apiKeyHeader.trim() || "Authorization",
    api_key_prefix: d.apiKeyPrefix,
    headers: d.headers,
    body_template: d.bodyTemplate,
    response_path: d.responsePath.trim(),
    pcm_sample_rate: Number(d.pcmSampleRate) || 24000,
    max_duration_s: Number(d.maxDurationS) || 30,
    voices: d.voices
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean),
    enabled: d.enabled,
  };
}

/**
 * Whether a URL points at this machine or the local network — the same rule as
 * the server's `isLocalUrl` (server/src/endpoints/types.ts). Anything else gets
 * a notice that prompts leave the network: Mirli says it is local-first, and
 * an endpoint is the one place a prompt can quietly stop being local.
 */
function isLocalUrl(url: string): boolean {
  let host: string;
  try {
    host = new URL(url).hostname.toLowerCase().replace(/^\[|\]$/g, "");
  } catch {
    return true; // half-typed: nothing to warn about yet
  }
  if (host === "localhost" || host.endsWith(".localhost")) return true;
  if (!host.includes(".") && !host.includes(":")) return true;
  if (/\.(local|lan|home|internal|home\.arpa)$/.test(host)) return true;
  const v4 = /^(\d+)\.(\d+)\.\d+\.\d+$/.exec(host);
  if (v4) {
    const [a, b] = [Number(v4[1]), Number(v4[2])];
    return a === 127 || a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254);
  }
  return host === "::1" || /^f[cd][0-9a-f]{2}:/.test(host) || /^fe[89ab][0-9a-f]:/.test(host);
}

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

/** "Homelab ACE-Step" → "homelab-ace-step": the id becomes the model id. */
function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "endpoint"
  );
}

export function EndpointSettingsCard() {
  const text = useText(settingsText);
  const t = text.endpoints;
  const { data } = useEndpoints();
  const save = useSaveEndpoint();
  const remove = useDeleteEndpoint();
  /** null: closed. `isNew` decides whether the id is still editable. */
  const [editing, setEditing] = useState<{ draft: Draft; isNew: boolean } | null>(null);

  const endpoints = data?.endpoints ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{text.settings.endpoints.label}</CardTitle>
        <CardDescription>
          {t.description}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {endpoints.length === 0 && (
          <p className="text-muted-foreground text-sm">{t.none}</p>
        )}
        {endpoints.map((ep) => (
          <div
            key={ep.id}
            className="border-border flex flex-wrap items-center justify-between gap-3 rounded-lg border px-3 py-2"
          >
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">{ep.name}</span>
                <Badge variant="secondary">{t.tasks[ep.task] ?? ep.task}</Badge>
                {!isLocalUrl(ep.url) && <Badge variant="outline">{t.offNetwork}</Badge>}
              </div>
              <p className="text-muted-foreground truncate font-mono text-xs">{ep.url}</p>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                checked={ep.enabled}
                aria-label={fmt(ep.enabled ? t.disable : t.enable, { name: ep.name })}
                disabled={save.isPending}
                onCheckedChange={(enabled) =>
                  save.mutate({ id: ep.id, input: { ...inputFrom(draftFrom(ep)), enabled } })
                }
              />
              <Button
                variant="ghost"
                size="icon"
                aria-label={fmt(t.edit, { name: ep.name })}
                onClick={() => setEditing({ draft: draftFrom(ep), isNew: false })}
              >
                <PencilIcon className="size-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={fmt(t.remove, { name: ep.name })}
                onClick={() => remove(ep, { description: t.removedDetail })}
              >
                <TrashIcon className="size-4" />
              </Button>
            </div>
          </div>
        ))}
        <Button variant="outline" onClick={() => setEditing({ draft: { ...EMPTY_DRAFT }, isNew: true })}>
          <PlusIcon className="size-4" />
          {t.add}
        </Button>
      </CardContent>

      {editing && (
        <EndpointDialog
          key={editing.draft.id || "new"}
          initial={editing.draft}
          isNew={editing.isNew}
          presets={data?.presets ?? []}
          variables={data?.variables ?? {}}
          takenIds={endpoints.map((e) => e.id)}
          saving={save.isPending}
          onClose={() => setEditing(null)}
          onSave={(id, input) => save.mutate({ id, input }, { onSuccess: () => setEditing(null) })}
        />
      )}
    </Card>
  );
}

function EndpointDialog({
  initial,
  isNew,
  presets,
  variables,
  takenIds,
  saving,
  onClose,
  onSave,
}: {
  initial: Draft;
  isNew: boolean;
  presets: EndpointPreset[];
  variables: Record<string, string>;
  takenIds: string[];
  saving: boolean;
  onClose: () => void;
  onSave: (id: string, input: AudioEndpointInput) => void;
}) {
  const text = useText(settingsText);
  const t = text.endpoints;
  const shared = useText(sharedText);
  const [draft, setDraft] = useState<Draft>(initial);
  /** Until the id is typed into directly, it follows the name. */
  const [idTouched, setIdTouched] = useState(!isNew);
  const [presetHint, setPresetHint] = useState<EndpointPreset | null>(null);
  const test = useTestEndpoint();

  const set = (patch: Partial<Draft>) => {
    setDraft((d) => {
      const next = { ...d, ...patch };
      if (!idTouched && "name" in patch) next.id = slugify(next.name);
      return next;
    });
    test.reset();
  };

  const applyPreset = (presetId: string) => {
    const preset = presets.find((p) => p.id === presetId);
    if (!preset) return;
    const e = preset.endpoint;
    setPresetHint(preset);
    set({
      // Follow the preset unless the name was typed: switching presets
      // should not leave the first one's label behind.
      name: !draft.name || draft.name === presetHint?.label ? preset.label : draft.name,
      task: e.task,
      url: e.url,
      apiKeyHeader: e.api_key_header,
      apiKeyPrefix: e.api_key_prefix,
      headers: e.headers,
      bodyTemplate: e.body_template,
      responsePath: e.response_path,
      pcmSampleRate: String(e.pcm_sample_rate),
      maxDurationS: String(e.max_duration_s),
      voices: e.voices.join(", "),
    });
  };

  const testResult = (r: { duration_s: number; sample_rate: number; channels: number }) => {
    const values = { seconds: r.duration_s.toFixed(1), khz: (r.sample_rate / 1000).toFixed(1) };
    return r.channels === 1 ? fmt(t.testedMono, values) : count(t.testedChannels, r.channels, values);
  };

  const idClash = isNew && takenIds.includes(draft.id);
  const idValid = /^[a-z0-9][a-z0-9-]{0,47}$/.test(draft.id);
  const canSave = draft.name.trim() && draft.url.trim() && idValid && !idClash && !saving;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isNew ? t.addTitle : fmt(t.edit, { name: initial.name })}</DialogTitle>
          <DialogDescription>
            {t.about}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {isNew && presets.length > 0 && (
            <div className="space-y-1.5">
              <Label htmlFor="ep-preset">{t.startFrom}</Label>
              <Select onValueChange={applyPreset}>
                <SelectTrigger id="ep-preset">
                  <SelectValue placeholder={t.pickPreset} />
                </SelectTrigger>
                <SelectContent>
                  {PRESET_GROUPS.map(({ hosted, id }) => {
                    const group = presets.filter((p) => p.hosted === hosted);
                    if (group.length === 0) return null;
                    return (
                      <SelectGroup key={id}>
                        <SelectLabel>{t.presetGroups[id]}</SelectLabel>
                        {group.map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    );
                  })}
                </SelectContent>
              </Select>
              {presetHint && (
                <p className="text-muted-foreground text-xs">
                  {presetHint.hint}{" "}
                  <a className="underline" href={presetHint.docs_url} target="_blank" rel="noreferrer">
                    {t.apiDocs}
                  </a>
                </p>
              )}
              {presetHint?.hosted && (
                <p className="rounded-md border border-sky-500/40 bg-sky-500/10 px-2.5 py-1.5 text-xs">
                  {rich(
                    t.billed,
                    {
                      link: (c) => (
                        <a className="underline" href={presetHint.pricing_url} target="_blank" rel="noreferrer">
                          {c}
                        </a>
                      ),
                    },
                    { host: hostOf(presetHint.endpoint.url) },
                  )}
                </p>
              )}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ep-name">{t.name}</Label>
              <Input id="ep-name" value={draft.name} onChange={(e) => set({ name: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ep-task">{t.usedFor}</Label>
              <Select value={draft.task} onValueChange={(v) => set({ task: v as Draft["task"] })}>
                <SelectTrigger id="ep-task">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sfx">{t.tasks.sfx}</SelectItem>
                  <SelectItem value="music">{t.tasks.music}</SelectItem>
                  <SelectItem value="speech">{t.tasks.speech}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ep-id">{t.id}</Label>
            <Input
              id="ep-id"
              value={draft.id}
              disabled={!isNew}
              className="font-mono text-xs"
              onChange={(e) => {
                setIdTouched(true);
                set({ id: e.target.value });
              }}
            />
            <p className="text-muted-foreground text-xs">
              {idClash
                ? t.idTaken
                : draft.id && !idValid
                  ? t.idInvalid
                  : fmt(t.idHint, { id: draft.id || "…" })}
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ep-url">{t.url}</Label>
            <Input
              id="ep-url"
              value={draft.url}
              placeholder="http://localhost:8080/v1/sound-generation"
              className="font-mono text-xs"
              onChange={(e) => set({ url: e.target.value })}
            />
            {draft.url.trim() && !isLocalUrl(draft.url.trim()) && (
              <p className="rounded-md border border-warn/40 bg-warn/10 px-2.5 py-1.5 text-xs">
                {rich(
                  t.outside,
                  { host: (c) => <span className="font-medium">{c}</span> },
                  { host: hostOf(draft.url.trim()) },
                )}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ep-key">{text.form.apiKeyOptional}</Label>
            {draft.apiKeySet && (
              <div className="flex items-center gap-2 text-xs">
                <EyeOffIcon className="text-muted-foreground size-3.5" aria-hidden="true" />
                <span>{t.keySaved}</span>
              </div>
            )}
            <Input
              id="ep-key"
              type="password"
              autoComplete="off"
              value={draft.apiKey}
              placeholder={
                draft.apiKeySet
                  ? text.form.replaceKey
                  : fmt(t.keySentAs, {
                      header: draft.apiKeyHeader.trim() || "Authorization",
                      prefix: draft.apiKeyPrefix,
                    })
              }
              onChange={(e) => set({ apiKey: e.target.value })}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="ep-key-header" className="text-xs font-normal">
                  {t.keyHeader}
                </Label>
                <Input
                  id="ep-key-header"
                  value={draft.apiKeyHeader}
                  placeholder="Authorization"
                  className="font-mono text-xs"
                  onChange={(e) => set({ apiKeyHeader: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="ep-key-prefix" className="text-xs font-normal">
                  {t.beforeKey}
                </Label>
                <Input
                  id="ep-key-prefix"
                  value={draft.apiKeyPrefix}
                  placeholder={t.beforeKeyNothing}
                  className="font-mono text-xs"
                  onChange={(e) => set({ apiKeyPrefix: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ep-body">{t.bodyTemplate}</Label>
            <Textarea
              id="ep-body"
              value={draft.bodyTemplate}
              rows={9}
              spellCheck={false}
              className="font-mono text-xs"
              onChange={(e) => set({ bodyTemplate: e.target.value })}
            />
            <details className="text-xs">
              <summary className="text-muted-foreground cursor-pointer">
                {t.variables}
              </summary>
              <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                {Object.entries(variables).map(([name, meaning]) => (
                  <div key={name} className="contents">
                    <dt className="font-mono">{`{{${name}}}`}</dt>
                    <dd className="text-muted-foreground">{meaning}</dd>
                  </div>
                ))}
              </dl>
            </details>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ep-max">{t.longestClip}</Label>
              <Input
                id="ep-max"
                inputMode="decimal"
                value={draft.maxDurationS}
                onChange={(e) => set({ maxDurationS: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ep-path">{t.responsePath}</Label>
              <Input
                id="ep-path"
                value={draft.responsePath}
                placeholder={t.responsePathPlaceholder}
                title={t.responsePathTitle}
                className="font-mono text-xs"
                onChange={(e) => set({ responsePath: e.target.value })}
              />
            </div>
          </div>

          {draft.task === "speech" && (
            <div className="space-y-1.5">
              <Label htmlFor="ep-voices">{t.voices}</Label>
              <Input
                id="ep-voices"
                value={draft.voices}
                placeholder="alloy, echo, nova"
                onChange={(e) => set({ voices: e.target.value })}
              />
              <p className="text-muted-foreground text-xs">
                {t.voicesHint}
              </p>
            </div>
          )}

          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="ep-enabled">{t.showInPickers}</Label>
            <Switch id="ep-enabled" checked={draft.enabled} onCheckedChange={(enabled) => set({ enabled })} />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="outline"
              disabled={!draft.url.trim() || test.isPending}
              onClick={() => test.mutate({ ...inputFrom(draft), id: isNew ? null : draft.id })}
            >
              {test.isPending && <Loader2Icon className="size-4 animate-spin" />}
              {t.test}
            </Button>
            {test.isSuccess && (
              <p className="flex items-center gap-1.5 text-xs">
                <CheckCircle2Icon className="size-4 text-ok" aria-hidden="true" />
                {testResult(test.data)}
              </p>
            )}
            {test.isError && <p className="text-destructive text-xs whitespace-pre-wrap">{errorMessage(test.error)}</p>}
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            {shared.cancel}
          </Button>
          <Button disabled={!canSave} onClick={() => onSave(draft.id, inputFrom(draft))}>
            {shared.save}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
