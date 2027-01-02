/** react-query wiring: keys, reads, and mutations with toast-on-error. */

import { count, getText } from "@/i18n/app";
import { requestsText } from "@/i18n/en/app/requests";
import { soundText } from "@/i18n/en/app/sound";
import { fmt } from "@/i18n/format";
import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
  type QueryClient,
  type QueryKey,
  type UseQueryResult,
} from "@tanstack/react-query";
import { useEffect, useEffectEvent, useMemo, useState } from "react";
import { toast } from "sonner";

import { forgetStoryDevices } from "@/hooks/use-track-devices";
import { followPlacement } from "@/lib/reading-order";
import { followMasterJob } from "@/lib/master-jobs";
import { useDock } from "@/lib/dock";
import { useExportStore } from "@/lib/export-store";
import { reversible, undoable, useHiddenFilter, useHiddenStore, type HiddenKind } from "@/lib/undo";
import {
  api,
  NO_CAPABILITIES,
  errorMessage,
  type Capabilities,
  type TrashKind,
  type TrashList,
  type AssistantChatRequest,
  type AssistantChatResponse,
  type AssistantOpenersRequest,
  type AssistantOpenersResponse,
  type AudioCppCatalogEntry,
  type AudioEndpoint,
  type AudioEndpointInput,
  type EndpointList,
  type EndpointTestResult,
  type HistoryEntry,
  type NewHistoryEntry,
  type AudioCppRuntimeStatus,
  type EnhanceLyricsRequest,
  type EnhanceLyricsResponse,
  type EnhanceRequest,
  type EnhanceResponse,
  type Model,
  type GenerateRequest,
  type HealthStatus,
  type UpdateStatus,
  type WyomingStatus,
  type Job,
  type JobRef,
  type CleanSettings,
  type MasterSettings,
  type ImageStatus,
  type InstrumentInfo,
  type LlmStatus,
  type McpCallQuery,
  type McpStatus,
  type Profile,
  type ProfileList,
  type Project,
  type RepaintRequest,
  type SegmentCreate,
  type SegmentGenerate,
  type SegmentPatch,
  type Session,
  type Story,
  type StoryBuilder,
  type StorySegment,
  type StoryTrack,
  type TrackPatch,
  type DirectoryListing,
  type Settings,
  type SettingsPatch,
  type SkillInstallRequest,
  type Sound,
  type SoundEditRequest,
  type SoundPatch,
  type SoundQuery,
  type SoundsPage,
  type SpeakRequest,
  type StemLevel,
  type StemSelection,
  type ConvertRequest,
  type TagCount,
  type TrainerStatus,
  type Voice,
  type VoiceCreate,
  type VoiceDesignRequest,
  type VoicePatch,
} from "./api";

export const qk = {
  health: ["health"] as const,
  update: ["update"] as const,
  wyoming: (...settings: unknown[]) => ["wyoming", ...settings] as const,
  jobs: ["jobs"] as const,
  models: ["models"] as const,
  audiocppCatalog: ["audiocpp-catalog"] as const,
  audiocppRuntime: ["audiocpp-runtime"] as const,
  sounds: (query: SoundQuery) => ["sounds", query] as const,
  sound: (id: string) => ["sound", id] as const,
  tags: ["tags"] as const,
  sessions: ["sessions"] as const,
  trash: ["trash"] as const,
  session: (id: string) => ["session", id] as const,
  projects: ["projects"] as const,
  stories: ["stories"] as const,
  story: (id: string) => ["story", id] as const,
  segments: (storyId: string) => ["story", storyId, "segments"] as const,
  tracks: (storyId: string) => ["story", storyId, "tracks"] as const,
  picture: (storyId: string) => ["story", storyId, "picture"] as const,
  voices: ["voices"] as const,
  trainedVoices: ["voices", "trained"] as const,
  trainer: ["trainer"] as const,
  settings: ["settings"] as const,
  capabilities: ["capabilities"] as const,
  fsDirs: (path: string | null) => ["fs-dirs", path] as const,
  profiles: ["profiles"] as const,
  llmStatus: ["llm-status"] as const,
  conversations: ["conversations"] as const,
  storyConversation: (storyId: string) => ["conversation", "story", storyId] as const,
  historyEntries: (id: string) => ["conversation", id, "entries"] as const,
  imageStatus: ["image-status"] as const,
  instruments: ["instruments"] as const,
  cleanInfo: ["clean"] as const,
  endpoints: ["endpoints"] as const,
  mcpStatus: ["mcp-status"] as const,
  mcpCalls: (query: McpCallQuery) => ["mcp-calls", query] as const,
  assistantOpeners: (key: string) => ["assistant-openers", key] as const,
  /** Not a query: the key every write to one story's arrangement shares, so
   *  the cache can tell whether any of them are still in flight. */
  storyEdits: (storyId: string) => ["story-edit", storyId] as const,
};

/**
 * Refetch a story once, after the last of its in-flight edits settles.
 *
 * A group drag is five PATCHes and a reorder. Invalidating after each one
 * meant a refetch that started after the first write could land after it and
 * before the rest — and overwrite their optimistic positions, so clips
 * snapped back and then jumped forward again. Only the last edit to settle
 * refetches; the ones before it leave the optimistic cache alone. (During
 * `onSettled` the settling mutation still counts as in flight, hence 1.)
 */
function settleStory(qc: QueryClient, storyId: string, extra: readonly QueryKey[] = []): void {
  if (qc.isMutating({ mutationKey: qk.storyEdits(storyId) }) > 1) return;
  void qc.invalidateQueries({ queryKey: qk.story(storyId) });
  for (const key of extra) void qc.invalidateQueries({ queryKey: key });
}

export function useHealth(): UseQueryResult<HealthStatus> {
  return useQuery({
    queryKey: qk.health,
    queryFn: () => api.getHealth(),
    refetchInterval: 5000,
    retry: false,
  });
}

/**
 * What the daily update check last learned. Read, never triggered: the server
 * does the asking on its own schedule, so this polls only its answer, and
 * rarely.
 */
/** Asked again whenever a setting that moves the server changes. */
export function useWyomingStatus(s: Settings): UseQueryResult<WyomingStatus> {
  return useQuery({
    queryKey: qk.wyoming(s.wyoming_enabled, s.wyoming_port, s.wyoming_lan),
    queryFn: () => api.getWyomingStatus(),
    enabled: Boolean(s.wyoming_enabled),
    retry: false,
  });
}

export function useUpdateStatus(): UseQueryResult<UpdateStatus> {
  return useQuery({
    queryKey: qk.update,
    queryFn: () => api.getUpdateStatus(),
    // Every five minutes: cheap (a local request), and it is how the star
    // button picks up the server's 15-minute star refresh.
    refetchInterval: 5 * 60 * 1000,
    retry: false,
  });
}

/** The "Check now" button. */
export function useCheckForUpdate() {
  const qc = useQueryClient();
  return useMutation<UpdateStatus, Error, void>({
    mutationFn: () => api.checkForUpdate(),
    onError: fail(getText(requestsText).checkForUpdatesFailed),
    onSuccess: (next) => qc.setQueryData(qk.update, next),
  });
}

export function useModels(): UseQueryResult<Model[]> {
  return useQuery({
    queryKey: qk.models,
    queryFn: () => api.listModels(),
    // A per-row SSE subscription drives live progress while its component
    // stays mounted, but that subscription (and the jobId that starts it) is
    // lost on remount — e.g. switching tabs and back. Polling while anything
    // is downloading is the fallback that catches the row back up instead of
    // leaving it stuck showing "Not installed" until some other query
    // invalidates.
    refetchInterval: (query) =>
      query.state.data?.some((e) => e.status === "downloading") ? 2000 : false,
  });
}

/** Every model the audio.cpp adapter could run, verified or not — the
 *  Models page's "Enable more models" section reads this. */
export function useAudioCppCatalog(): UseQueryResult<AudioCppCatalogEntry[]> {
  return useQuery({
    queryKey: qk.audiocppCatalog,
    queryFn: () => api.listAudioCppCatalog(),
  });
}

/** Which audio.cpp binary resolved, how, and where its weights live. */
export function useAudioCppRuntime(): UseQueryResult<AudioCppRuntimeStatus> {
  return useQuery({
    queryKey: qk.audiocppRuntime,
    queryFn: () => api.getAudioCppRuntime(),
  });
}

/** Starts the audio.cpp runtime install. The job id lands in the runtime
 *  status (`install_job_id`), which is what every place showing the runtime
 *  follows, so refetching it is how they all pick the job up. */
export function useAudioCppEngineInstall() {
  const qc = useQueryClient();
  return useMutation<JobRef, Error, void>({
    mutationFn: () => api.installAudioCppEngine(),
    onError: fail(getText(requestsText).startInstallFailed),
    onSuccess: () => void qc.invalidateQueries({ queryKey: qk.audiocppRuntime }),
  });
}

/** Toggles one audio.cpp catalog id on or off. Takes the *current* catalog so
 *  it can compute the full enabled-ids list to send — the backend replaces
 *  the whole list on PATCH, it doesn't diff. */
export function useSetAudioCppEnabled() {
  const qc = useQueryClient();
  return useMutation<
    Settings,
    Error,
    { entry: AudioCppCatalogEntry; enabled: boolean; catalog: AudioCppCatalogEntry[] }
  >({
    mutationFn: ({ entry, enabled, catalog }) => {
      const current = new Set(
        catalog.filter((e) => !e.always_on && e.enabled).map((e) => e.id),
      );
      if (enabled) current.add(entry.id);
      else current.delete(entry.id);
      return api.updateSettings({ enabled_audiocpp_models: [...current] });
    },
    onError: fail(getText(requestsText).updateModelFailed),
    onSuccess: (next, { entry, enabled }) => {
      qc.setQueryData(qk.settings, next);
      void qc.invalidateQueries({ queryKey: qk.audiocppCatalog });
      void qc.invalidateQueries({ queryKey: qk.models });
      toast.success(fmt(enabled ? getText(requestsText).modelEnabled : getText(requestsText).modelDisabled, { name: entry.name }));
    },
  });
}

/** Engine/model install state and the current mode. Per-row install progress
 *  comes from `useJobStream` the same way the Models page tracks audio.cpp
 *  downloads — the row invalidates this on job completion rather than this
 *  query polling. */
export function useLlmStatus(): UseQueryResult<LlmStatus> {
  return useQuery({ queryKey: qk.llmStatus, queryFn: () => api.getLlmStatus() });
}

/**
 * Whether the assistant can answer at all.
 *
 * Everything it does — a reply, a rewritten prompt, a plan for the timeline —
 * goes through the same endpoint, and with the mode off the server refuses
 * before it reads the question ("Prompt enhancement is off…"). So this is
 * the switch a chat surface asks before offering itself: a thread whose every
 * turn is the same error is worse than no thread.
 *
 * Optimistic while the status is still loading. Guessing "off" first would
 * take the panel off the screen and then put it back a moment later, and of
 * the two wrong guesses this is the one nobody sees.
 */
export function useAssistantEnabled(): boolean {
  const status = useLlmStatus();
  return status.data === undefined || status.data.mode !== "off";
}

/** No toast on error — the composer shows the failure inline (the message is
 *  almost always actionable: "off", "not downloaded yet", endpoint down). */
/**
 * What happened in this studio, and who caused it.
 *
 * Two queries rather than one: the conversation is found by story, then its
 * entries are fetched by id. Keeping them apart means appending an entry
 * invalidates the list without refetching the lookup, and a studio that has
 * never been talked to costs one request that returns null.
 */
export function useStoryConversation(storyId: string | null) {
  return useQuery({
    queryKey: qk.storyConversation(storyId ?? ""),
    queryFn: () => api.conversationForStory(storyId as string),
    enabled: Boolean(storyId),
  });
}

export function useHistoryEntries(conversationId: string | null) {
  return useQuery({
    queryKey: qk.historyEntries(conversationId ?? ""),
    queryFn: () => api.conversationEntries(conversationId as string),
    enabled: Boolean(conversationId),
  });
}

/**
 * Append to a studio's history, creating the conversation on first write.
 *
 * Lazy on purpose: a studio nobody has spoken in should not carry an empty
 * thread, and the first thing said is what names it. The caller does not have
 * to know whether one exists yet.
 */
export function useAppendHistory(storyId: string | null) {
  const qc = useQueryClient();
  return useMutation<HistoryEntry[], Error, NewHistoryEntry[]>({
    mutationFn: async (entries) => {
      if (!storyId) return [];
      let convo = await api.conversationForStory(storyId);
      if (!convo) convo = await api.createConversation(null, storyId);
      return api.appendHistory(convo.id, entries);
    },
    onSuccess: (_entries) => {
      void qc.invalidateQueries({ queryKey: qk.storyConversation(storyId ?? "") });
      void qc.invalidateQueries({ queryKey: qk.conversations });
      void qc.invalidateQueries({ queryKey: ["conversation"] });
    },
    // History is a record, not the work. A failed write must never surface as
    // a toast over the thing the person was actually doing.
    onError: () => {},
  });
}

export function useEnhance() {
  return useMutation<EnhanceResponse, Error, EnhanceRequest>({
    mutationFn: (req) => api.enhancePrompt(req),
  });
}

/** Writes a full lyric sheet — a different skill from `useEnhance` above, see
 *  `llm/enhance.ts`'s `buildLyricsMessages`. No toast, same reasoning as
 *  `useEnhance`: the failure is shown inline where the user is already looking. */
/** One assistant turn. No toast, same as `useEnhance`: the thread shows the
 *  failure where the reply would have been. */
export function useAssistantChat() {
  return useMutation<AssistantChatResponse, Error, AssistantChatRequest>({
    mutationFn: (req) => api.assistantChat(req),
  });
}

/** Fingerprint the arrangement, not the playhead — that ticks constantly. */
function openerStudioKey(studio: AssistantOpenersRequest["studio"]): string {
  if (!studio) return "";
  const tracks = studio.tracks
    .map((t) => `${t.track_index}:${t.name ?? ""}:${t.muted ? 1 : 0}:${t.soloed ? 1 : 0}`)
    .join("|");
  const labels = studio.clips.map((c) => c.label);
  return `${tracks}#${labels.length}:${labels.join("|")}`;
}

/** Empty-thread chips. No toast: the chat falls back to static openers. */
export function useAssistantOpeners(studio: AssistantOpenersRequest["studio"], enabled = true) {
  return useQuery<AssistantOpenersResponse, Error>({
    enabled,
    queryKey: qk.assistantOpeners(openerStudioKey(studio)),
    queryFn: () => api.assistantOpeners({ studio: studio ?? null }),
    retry: 1,
    staleTime: 5 * 60 * 1000,
  });
}

export function useEnhanceLyrics() {
  return useMutation<EnhanceLyricsResponse, Error, EnhanceLyricsRequest>({
    mutationFn: (req) => api.enhanceLyrics(req),
  });
}

export function useLlmEngineInstall() {
  const qc = useQueryClient();
  return useMutation<JobRef, Error, void>({
    mutationFn: () => api.installLlmEngine(),
    onError: fail(getText(requestsText).startInstallFailed),
    onSuccess: () => void qc.invalidateQueries({ queryKey: qk.llmStatus }),
  });
}

export function useLlmModelDownload() {
  const qc = useQueryClient();
  return useMutation<JobRef, Error, string>({
    mutationFn: (id) => api.downloadLlmModel(id),
    onError: fail(getText(requestsText).downloadFailedToStart),
    onSuccess: () => void qc.invalidateQueries({ queryKey: qk.llmStatus }),
  });
}

export function useLlmModelDelete() {
  const qc = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: (id) => api.deleteLlmModel(id),
    onError: fail(getText(requestsText).deleteWeightsFailed),
    onSuccess: () => void qc.invalidateQueries({ queryKey: qk.llmStatus }),
  });
}

/* ---------------------------------------------------- sampled instruments */

/** The VSCO 2 CE instruments and which are installed. Download progress comes
 *  from `useJobStream`; the row invalidates this when its job finishes. */
export function useInstruments(): UseQueryResult<InstrumentInfo[]> {
  return useQuery({ queryKey: qk.instruments, queryFn: () => api.listInstruments() });
}

export function useInstrumentDownload() {
  return useMutation<JobRef, Error, string>({
    mutationFn: (id) => api.downloadInstrument(id),
    onError: fail(getText(requestsText).downloadFailedToStart),
  });
}

export function useInstrumentDelete() {
  const qc = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: (id) => api.deleteInstrument(id),
    onError: fail(getText(requestsText).deleteSamplesFailed),
    onSuccess: () => void qc.invalidateQueries({ queryKey: qk.instruments }),
  });
}

/* ------------------------------------------------------------------ artwork */

export function useImageStatus(): UseQueryResult<ImageStatus> {
  return useQuery({ queryKey: qk.imageStatus, queryFn: () => api.getImageStatus() });
}

/* ---------------------------------------------------- custom endpoints */

export function useEndpoints(): UseQueryResult<EndpointList> {
  const hidden = useHiddenFilter("endpoint");
  return useQuery({
    queryKey: qk.endpoints,
    queryFn: () => api.listEndpoints(),
    select: hidden && ((d: EndpointList) => ({ ...d, endpoints: hidden(d.endpoints) })),
  });
}

/** Saving or deleting an endpoint changes the model list too — each endpoint
 *  is a model — so both are refetched. */
export function useSaveEndpoint() {
  const qc = useQueryClient();
  return useMutation<AudioEndpoint, Error, { id: string; input: AudioEndpointInput }>({
    mutationFn: ({ id, input }) => api.saveEndpoint(id, input),
    onError: fail(getText(requestsText).saveEndpointFailed),
    onSuccess: (saved) => {
      toast.success(fmt(getText(requestsText).saved, { name: saved.name }));
      void qc.invalidateQueries({ queryKey: qk.endpoints });
      void qc.invalidateQueries({ queryKey: qk.models });
    },
  });
}

export function useDeleteEndpoint() {
  return useDeleteWithUndo("endpoint", (id) => api.deleteEndpoint(id), [qk.endpoints, qk.models], getText(requestsText).deleteEndpointFailed);
}

/** No toast on error: the form shows the failure inline, next to the button
 *  that caused it, since reading it is the point of testing. */
export function useTestEndpoint() {
  return useMutation<
    EndpointTestResult,
    Error,
    AudioEndpointInput & { id?: string | null; prompt?: string | null }
  >({
    mutationFn: (input) => api.testEndpoint(input),
  });
}

export function useImageEngineInstall() {
  const qc = useQueryClient();
  return useMutation<JobRef, Error, void>({
    mutationFn: () => api.installImageEngine(),
    onError: fail(getText(requestsText).startInstallFailed),
    onSuccess: () => void qc.invalidateQueries({ queryKey: qk.imageStatus }),
  });
}

export function useImageModelDownload() {
  const qc = useQueryClient();
  return useMutation<JobRef, Error, string>({
    mutationFn: (id) => api.downloadImageModel(id),
    onError: fail(getText(requestsText).downloadFailedToStart),
    onSuccess: () => void qc.invalidateQueries({ queryKey: qk.imageStatus }),
  });
}

export function useImageModelDelete() {
  const qc = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: (id) => api.deleteImageModel(id),
    onError: fail(getText(requestsText).deleteWeightsFailed),
    onSuccess: () => void qc.invalidateQueries({ queryKey: qk.imageStatus }),
  });
}

/**
 * Draw or clear a sound's cover art.
 *
 * Every sound list is invalidated on success rather than the one row patched:
 * a sound appears in the library, its detail page and any stem group, and a
 * cover that updated in one of those but not the others would look like a bug.
 */
export function useSoundArtwork() {
  const qc = useQueryClient();
  return useMutation<Sound, Error, string>({
    mutationFn: (id) => api.generateSoundArtwork(id),
    onError: fail(getText(requestsText).drawCoverFailed),
    onSuccess: (sound) => {
      qc.setQueryData(qk.sound(sound.id), sound);
      void qc.invalidateQueries({ queryKey: ["sounds"] });
    },
  });
}

export function useVoiceArtwork() {
  const qc = useQueryClient();
  return useMutation<Voice, Error, string>({
    mutationFn: (id) => api.generateVoiceArtwork(id),
    onError: fail(getText(requestsText).drawAvatarFailed),
    onSuccess: () => void qc.invalidateQueries({ queryKey: qk.voices }),
  });
}

export function useSounds(query: SoundQuery, enabled = true): UseQueryResult<SoundsPage> {
  const hidden = useHiddenFilter("sound");
  return useQuery({
    queryKey: qk.sounds(query),
    queryFn: () => api.listSounds(query),
    enabled,
    select:
      hidden &&
      ((page: SoundsPage) => {
        const items = hidden(page.items);
        return { ...page, items, total: page.total - (page.items.length - items.length) };
      }),
  });
}

const SOUNDS_PER_PAGE = 100;
/** The most one list request returns, and the most an export or batch takes. */
export const MAX_SOUNDS = 500;
/** The most one variation set holds. */
export const MAX_SET_SOUNDS = 200;

type SoundListQuery = Omit<SoundQuery, "limit" | "offset">;
const soundPage = (query: SoundListQuery, i: number): SoundQuery => ({ ...query, limit: SOUNDS_PER_PAGE, offset: i * SOUNDS_PER_PAGE });
/** How long the pages stay in memory after leaving the list, to come back to. */
const SOUND_PAGES_KEPT_MS = 30 * 60_000;

/**
 * A list of sounds that grows a page at a time. Each page is its own query, so
 * a change to one sound refreshes them like any other list. A page past the
 * first that fails is reported as `moreFailed`; the sounds before it stay.
 *
 * Only the first page and those near the screen (`onNear`) refresh at once. The
 * others do when they come near again, or one star would fetch them all.
 *
 * `restore` is a list left earlier, opened at as many of its pages as are kept.
 */
export function useSoundList(query: SoundListQuery, enabled = true, restore?: { query: SoundListQuery; pages: number }) {
  const qc = useQueryClient();
  const list = JSON.stringify(query);
  // Kept with the list it counts for, so a new search starts at one page again.
  const [loaded, setLoaded] = useState(() => {
    if (!restore) return { list, pages: 1 };
    let kept = 0;
    while (kept < restore.pages && qc.getQueryData(qk.sounds(soundPage(restore.query, kept)))) kept++;
    return { list: JSON.stringify(restore.query), pages: Math.max(1, kept) };
  });
  const pages = loaded.list === list ? loaded.pages : 1;
  const [near, setNear] = useState("0");
  const hidden = useHiddenFilter("sound");
  const nearPages = new Set([0, ...near.split(",").map(Number)]);
  const isNear = (i: number) => nearPages.has(i);
  const results = useQueries({
    queries: Array.from({ length: pages }, (_, i) => {
      const page = soundPage(query, i);
      const key = qk.sounds(page);
      return {
        queryKey: key,
        queryFn: () => api.listSounds(page),
        enabled: enabled && (isNear(i) || !qc.getQueryData(key)),
        gcTime: SOUND_PAGES_KEPT_MS,
      };
    }),
    combine: combinePages,
  });
  const { all, first, last } = results;

  // A sound made or deleted elsewhere moves every page after it, so pages that
  // count differently would repeat or skip one. The older ones are asked again,
  // unless the last try failed: that would ask for ever.
  const seen = results.counts.filter((c, i) => isNear(i) && c.total !== undefined);
  const newest = seen.reduce((a, b) => (b.at > a.at ? b : a), seen[0]!);
  const behind = seen.filter((c) => c.total !== newest?.total && !c.fetching && !c.failed).map((c) => c.page).join();
  const refreshBehind = useEffectEvent((which: string) => {
    for (const i of which.split(",")) void qc.refetchQueries({ queryKey: qk.sounds(soundPage(query, Number(i))), exact: true });
  });
  useEffect(() => {
    if (behind) refreshBehind(behind);
  }, [behind]);
  const items = useMemo(() => (all && hidden ? hidden(all) : all), [all, hidden]);
  const gone = (all?.length ?? 0) - (items?.length ?? 0);
  const total = first.data ? first.data.total - gone : 0;
  const hasMore = Boolean(last.data && last.data.items.length === SOUNDS_PER_PAGE && pages * SOUNDS_PER_PAGE < last.data.total);
  return {
    data: items && { items, total },
    isLoading: first.isLoading,
    isError: first.isError,
    error: first.error,
    pages,
    /** Tell it which rows are drawn, by their places in `data.items`. */
    onNear: (drawn: [number, number][]) => {
      const now = new Set(drawn.flatMap(([from, to]) => [from, to + gone]).map((i) => Math.floor(i / SOUNDS_PER_PAGE)));
      setNear([...now].sort((a, b) => a - b).join());
    },
    hasMore,
    loadingMore: pages > 1 && last.isFetching && !last.data,
    moreFailed: pages > 1 && last.isError && !last.data,
    loadMore: () => (last.data ? hasMore && setLoaded({ list, pages: pages + 1 }) : void last.refetch()),
  };
}

function combinePages(results: UseQueryResult<SoundsPage>[]) {
  const first = results[0]!;
  // A sound can sit on two pages for a moment, while a change moves the list.
  const seen = new Map<string, Sound>();
  for (const page of results) for (const s of page.data?.items ?? []) if (!seen.has(s.id)) seen.set(s.id, s);
  const counts = results.map((r, page) => ({ page, total: r.data?.total, at: r.dataUpdatedAt, fetching: r.isFetching, failed: r.isError }));
  return { all: first.data && [...seen.values()], first, last: results.at(-1)!, counts };
}

export function useSound(id: string | null): UseQueryResult<Sound> {
  return useQuery({
    queryKey: qk.sound(id ?? ""),
    queryFn: () => api.getSound(id as string),
    enabled: Boolean(id),
  });
}

export function useTags(): UseQueryResult<TagCount[]> {
  return useQuery({ queryKey: qk.tags, queryFn: () => api.listTags() });
}

/** What this server allows. Fixed for the server's lifetime, so fetched once.
 *  The shell waits for it (see App.tsx), so `useCan()` below never guesses. */
export function useCapabilities(): UseQueryResult<Capabilities> {
  return useQuery({
    queryKey: qk.capabilities,
    queryFn: () => api.getCapabilities(),
    staleTime: Infinity,
    // The shell waits on this, so give up fast and say so (App.tsx) rather
    // than hold a blank window through the default three slow retries.
    retry: 1,
    retryDelay: 500,
  });
}

/**
 * The capabilities, for gating UI: `const can = useCan(); can.reveal && …`.
 *
 * Fails closed: until the server has answered, and if it never does, nothing
 * that touches the host is offered. (An older server without the route
 * answers 404, which `getCapabilities` turns into the desktop defaults.)
 */
export function useCan(): Capabilities {
  return useCapabilities().data ?? NO_CAPABILITIES;
}

export function useSettings(): UseQueryResult<Settings> {
  return useQuery({ queryKey: qk.settings, queryFn: () => api.getSettings() });
}

/**
 * One folder's subfolders, for the "Browse…" pickers in Settings.
 *
 * `path` of null means "wherever the server calls home". Kept fresh for only a
 * moment — a folder listing is the sort of thing that changes underneath you,
 * and the picker is open for seconds at a time.
 */
export function useBrowseDirectories(
  path: string | null,
  enabled: boolean,
): UseQueryResult<DirectoryListing> {
  return useQuery({
    queryKey: qk.fsDirs(path),
    queryFn: () => api.browseDirectories(path),
    enabled,
    staleTime: 5_000,
  });
}

/** Connection details, connected agents and totals — the Agents page's main
 *  fetch. Polled: this is "who's active right now", not a one-shot read. */
export function useMcpStatus(): UseQueryResult<McpStatus> {
  return useQuery({
    queryKey: qk.mcpStatus,
    queryFn: () => api.getMcpStatus(),
    refetchInterval: 4000,
  });
}

export function useMcpCalls(query: McpCallQuery = {}) {
  return useQuery({
    queryKey: qk.mcpCalls(query),
    queryFn: () => api.listMcpCalls(query),
    refetchInterval: 3000,
  });
}

export function useInstallSkills() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (req: SkillInstallRequest) => api.installSkills(req),
    onError: fail(getText(requestsText).installSkillsFailed),
    onSuccess: (result) => {
      toast.success(count(getText(requestsText).skillsInstalled, result.installed.length), {
        description: result.dest,
      });
      void qc.invalidateQueries({ queryKey: qk.mcpStatus });
    },
  });
}

/** Nothing fails silently — every mutation surfaces its error as a toast. */
function fail(action: string) {
  return (err: unknown) => {
    if (err instanceof DOMException && err.name === "AbortError") return;
    toast.error(action, { description: errorMessage(err) });
  };
}

export function useGenerate() {
  const qc = useQueryClient();
  return useMutation<JobRef, Error, GenerateRequest>({
    // Stamped here, once, rather than at every call site — the app is the
    // one caller that always knows what it is.
    mutationFn: (req) => api.generate({ origin: { source: "app" }, ...req }),
    onError: fail(getText(requestsText).generationFailedToStart),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.health });
      // Wakes the queue indicator. `useJobs` only polls while it can see
      // something in flight, so without this the first submission after an
      // idle spell never shows up in it at all.
      void qc.invalidateQueries({ queryKey: qk.jobs });
      // A first generation creates a session server-side; Recent should show
      // it as soon as the job is queued, not once the audio lands minutes later.
      void qc.invalidateQueries({ queryKey: qk.sessions });
    },
  });
}

/**
 * The job list, for the queue indicator.
 *
 * Polled rather than streamed: the per-job SSE in `useJobStream` follows one
 * job someone is watching, and the queue needs to know when a job it has never
 * seen appears — including ones queued from another surface, another window or
 * an MCP agent. Two seconds while anything is in flight, off entirely when the
 * queue is empty, so an idle app makes no requests for this at all.
 */
export function useJobs(limit = 50): UseQueryResult<Job[]> {
  return useQuery({
    queryKey: qk.jobs,
    queryFn: () => api.listJobs(limit),
    refetchInterval: (query) =>
      query.state.data?.some((j) => j.status === "queued" || j.status === "running")
        ? 2000
        : false,
  });
}

export function useCancelJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.cancelJob(id),
    onError: fail(getText(requestsText).cancelJobFailed),
    // The queue list is polled, so without this a removed item sits there for
    // up to two seconds looking like the click missed.
    onSuccess: () => void qc.invalidateQueries({ queryKey: qk.jobs }),
  });
}

export function useModelAction() {
  const qc = useQueryClient();
  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: qk.models });
    void qc.invalidateQueries({ queryKey: qk.health });
  };

  const download = useMutation({
    mutationFn: (id: string) => api.downloadModel(id),
    onError: fail(getText(requestsText).downloadFailedToStart),
    onSuccess: invalidate,
  });
  const load = useMutation({
    mutationFn: (id: string) => api.loadModel(id),
    onError: fail(getText(requestsText).loadModelFailed),
    onSuccess: (model) => {
      toast.success(fmt(getText(requestsText).modelLoaded, { name: model.name }));
      invalidate();
    },
  });
  const unload = useMutation({
    mutationFn: (id: string) => api.unloadModel(id),
    onError: fail(getText(requestsText).unloadModelFailed),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.deleteModelWeights(id),
    onError: fail(getText(requestsText).deleteWeightsFailed),
    onSuccess: () => {
      toast.success(getText(requestsText).weightsDeleted);
      invalidate();
    },
  });

  const dismissFailure = useMutation({
    mutationFn: (id: string) => api.clearModelDownloadFailure(id),
    onSuccess: invalidate,
  });

  return { download, load, unload, remove, dismissFailure };
}

export function useUpdateSound() {
  const qc = useQueryClient();
  return useMutation<Sound, Error, { id: string; patch: SoundPatch }>({
    mutationFn: ({ id, patch }) => api.updateSound(id, patch),
    onError: fail(getText(requestsText).saveSoundFailed),
    onSuccess: (sound, { patch }) => {
      // The docked panel reads this sound's own query: show the change now.
      qc.setQueryData(qk.sound(sound.id), sound);
      void qc.invalidateQueries({ queryKey: ["sounds"] });
      void qc.invalidateQueries({ queryKey: qk.sound(sound.id) });
      void qc.invalidateQueries({ queryKey: qk.tags });
      // Moving a sound in/out of a project changes project sound_counts too.
      if ("project_id" in patch) void qc.invalidateQueries({ queryKey: qk.projects });
    },
  });
}

/** Applies one non-destructive edit and returns the newly created derived
 *  sound — the source sound is never modified. */
export function useEditSound() {
  const qc = useQueryClient();
  return useMutation<Sound, Error, { id: string; req: SoundEditRequest }>({
    mutationFn: ({ id, req }) => api.editSound(id, req),
    onError: fail(getText(requestsText).applyEditFailed),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["sounds"] });
    },
  });
}

/** Clean up a recording. The result is offered in a toast, wherever the app is by then. */
export function useCleanSound() {
  const qc = useQueryClient();
  return useMutation<JobRef, Error, { id: string; settings: CleanSettings }>({
    mutationFn: ({ id, settings }) => api.cleanSound(id, settings),
    onSuccess: ({ job_id }) => {
      const t = getText(soundText);
      const failed = (message?: string | null) => void toast.error(t.clean.failed, { description: message || undefined });
      api.subscribeJob(
        job_id,
        (job) => {
          if (job.status === "error") return failed(job.error);
          const id = job.status === "done" ? job.result?.sounds?.[0] : undefined;
          if (!id) return;
          void qc.invalidateQueries({ queryKey: ["sounds"] });
          void qc.invalidateQueries({ queryKey: qk.cleanInfo });
          toast.success(t.clean.done, {
            action: { label: t.actions.open, onClick: () => useDock.getState().open({ kind: "sound", id }) },
          });
        },
        (error) => failed(errorMessage(error)),
      );
    },
    onError: fail(getText(soundText).clean.failed),
  });
}

/** Whether removing noise will download its model first. */
export function useCleanInfo() {
  return useQuery({ queryKey: qk.cleanInfo, queryFn: () => api.cleanInfo() });
}

/** Master a sound. The job is followed in `lib/master-jobs`. */
export function useMasterSound() {
  const qc = useQueryClient();
  return useMutation<JobRef, Error, { id: string; settings: MasterSettings }>({
    mutationFn: ({ id, settings }) => api.masterSound(id, settings),
    // Here, not on `mutate`: this still runs after the dialog has closed.
    onSuccess: ({ job_id }, { id, settings }) => followMasterJob(id, job_id, settings, qc),
    onError: fail(getText(requestsText).startMasteringFailed),
  });
}

/**
 * Split a sound into stems. Async, unlike editSound — separation runs the
 * same audio.cpp subprocess path as generation, so it returns a job to poll
 * or subscribe to rather than the stems directly. The caller is responsible
 * for tracking the returned job and invalidating `["sounds"]` once it's done.
 */
/* ------------------------------------------------------------------ voices */

export function useVoices(): UseQueryResult<Voice[]> {
  const hidden = useHiddenFilter("voice");
  return useQuery({ queryKey: qk.voices, queryFn: () => api.listVoices(), select: hidden && ((v: Voice[]) => hidden(v)) });
}

export function useCreateVoice() {
  const qc = useQueryClient();
  return useMutation<Voice, Error, VoiceCreate>({
    mutationFn: (req) => api.createVoice(req),
    onError: fail(getText(requestsText).saveVoiceFailed),
    onSuccess: (voice) => {
      toast.success(fmt(getText(requestsText).savedQuoted, { name: voice.name }));
      void qc.invalidateQueries({ queryKey: qk.voices });
    },
  });
}

export function useDesignVoice() {
  const qc = useQueryClient();
  return useMutation<JobRef, Error, VoiceDesignRequest>({
    mutationFn: (req) => api.designVoice(req),
    onError: fail(getText(requestsText).startTakesFailed),
    onSuccess: () => void qc.invalidateQueries({ queryKey: qk.jobs }),
  });
}

export function useSaveDesignedVoice() {
  const qc = useQueryClient();
  return useMutation<Voice, Error, { takeId: string; name: string; modelId?: string | null }>({
    mutationFn: ({ takeId, name, modelId }) => api.saveDesignTake(takeId, name, modelId),
    onError: fail(getText(requestsText).saveVoiceFailed),
    onSuccess: (voice) => {
      toast.success(fmt(getText(requestsText).savedQuoted, { name: voice.name }));
      void qc.invalidateQueries({ queryKey: qk.voices });
    },
  });
}

export function useUploadVoice() {
  const qc = useQueryClient();
  return useMutation<
    Voice,
    Error,
    {
      name: string;
      file: Blob;
      notes?: string | null;
      modelId?: string | null;
      tidy?: boolean;
      referenceText?: string | null;
    }
  >({
    mutationFn: ({ name, file, notes, modelId, tidy, referenceText }) =>
      api.uploadVoice(name, file, notes, modelId, tidy, referenceText),
    onError: fail(getText(requestsText).uploadReferenceClipFailed),
    onSuccess: (voice) => {
      toast.success(fmt(getText(requestsText).savedQuoted, { name: voice.name }));
      void qc.invalidateQueries({ queryKey: qk.voices });
    },
  });
}

export function useUpdateVoice() {
  const qc = useQueryClient();
  return useMutation<Voice, Error, { id: string; patch: VoicePatch }>({
    mutationFn: ({ id, patch }) => api.updateVoice(id, patch),
    // A tag change sends the whole list, so the next one has to build on this
    // one before the refetch lands.
    onMutate: ({ id, patch }) => {
      const { tags } = patch;
      if (!tags) return;
      void qc.cancelQueries({ queryKey: qk.voices });
      qc.setQueryData<Voice[]>(qk.voices, (list) => list?.map((v) => (v.id === id ? { ...v, tags } : v)));
    },
    onError: (error) => {
      fail(getText(requestsText).updateVoiceFailed)(error);
      void qc.invalidateQueries({ queryKey: qk.voices });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.voices });
    },
  });
}

export function useDeleteVoice() {
  return useDeleteWithUndo("voice", (id) => api.deleteVoice(id), [qk.voices], getText(requestsText).deleteVoiceFailed, (id) => {
    if (useDock.getState().isOpen("voice", id)) useDock.getState().close();
  });
}

export function useAddVoiceSample() {
  const qc = useQueryClient();
  return useMutation<
    Voice,
    Error,
    {
      voiceId: string;
      source: { file: Blob } | { sourceSoundId: string };
      tidy?: boolean;
      referenceText?: string | null;
    }
  >({
    mutationFn: ({ voiceId, source, tidy, referenceText }) =>
      api.addVoiceSample(voiceId, source, tidy, referenceText),
    onError: fail(getText(requestsText).addClipFailed),
    onSuccess: () => void qc.invalidateQueries({ queryKey: qk.voices }),
  });
}

export function useDeleteVoiceSample() {
  const qc = useQueryClient();
  return useMutation<Voice, Error, { voiceId: string; sampleId: string }>({
    mutationFn: ({ voiceId, sampleId }) => api.deleteVoiceSample(voiceId, sampleId),
    onError: fail(getText(requestsText).removeClipFailed),
    onSuccess: () => void qc.invalidateQueries({ queryKey: qk.voices }),
  });
}

/** Fetches the export and hands it to the browser as a file download — the
 *  same anchor trick `downloadSound` uses, since the JSON has to come through
 *  `request` (and the mock) rather than a bare link. */
export function useExportVoice() {
  return useMutation<void, Error, Voice>({
    mutationFn: async (voice) => {
      const file = await api.exportVoice(voice.id);
      const blob = new Blob([JSON.stringify(file)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      try {
        const a = document.createElement("a");
        a.href = url;
        a.download = `${voice.name.replace(/[\\/:*?"<>|]+/g, "").trim() || "voice"}.soundbox-voice.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      } finally {
        URL.revokeObjectURL(url);
      }
    },
    onError: fail(getText(requestsText).exportVoiceFailed),
  });
}

export function useImportVoice() {
  const qc = useQueryClient();
  return useMutation<Voice, Error, File>({
    mutationFn: async (file) => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(await file.text());
      } catch {
        throw new Error(getText(requestsText).notAVoiceFile);
      }
      return api.importVoice(parsed);
    },
    onError: fail(getText(requestsText).importVoiceFailed),
    onSuccess: (voice) => {
      toast.success(fmt(getText(requestsText).imported, { name: voice.name }));
      void qc.invalidateQueries({ queryKey: qk.voices });
    },
  });
}

export function useSpeak() {
  const qc = useQueryClient();
  return useMutation<JobRef, Error, SpeakRequest>({
    mutationFn: (req) => api.speak({ origin: { source: "app" }, ...req }),
    onError: fail(getText(requestsText).startReadFailed),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.health });
      void qc.invalidateQueries({ queryKey: qk.jobs });
      void qc.invalidateQueries({ queryKey: qk.sessions });
    },
  });
}

export function useConvertVoice() {
  const qc = useQueryClient();
  return useMutation<JobRef, Error, ConvertRequest>({
    mutationFn: (req) => api.convert({ origin: { source: "app" }, ...req }),
    onError: fail(getText(requestsText).startConversionFailed),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.health });
      void qc.invalidateQueries({ queryKey: qk.jobs });
    },
  });
}

/* ---------------------------------------------------------- trained voices */

/** Trained singing voices: the ones the Convert vocals picker offers next to
 *  clones. Polled while one is training, so a status change elsewhere (a
 *  cancel from the queue, a finished run) shows without a reload. */
export function useTrainedVoices(): UseQueryResult<Voice[]> {
  return useQuery({
    queryKey: qk.trainedVoices,
    queryFn: () => api.listTrainedVoices(),
    refetchInterval: (query) =>
      query.state.data?.some((v) => v.trained?.status === "training") ? 3000 : false,
  });
}

export function useTrainerStatus(): UseQueryResult<TrainerStatus> {
  return useQuery({ queryKey: qk.trainer, queryFn: () => api.getTrainerStatus() });
}

export function useCreateTrainedVoice() {
  const qc = useQueryClient();
  return useMutation<Voice, Error, { name: string; notes?: string | null; consent: true }>({
    mutationFn: (req) => api.createTrainedVoice(req),
    onError: fail(getText(requestsText).startVoiceFailed),
    onSuccess: () => void qc.invalidateQueries({ queryKey: qk.trainedVoices }),
  });
}

export function useTrainVoice() {
  const qc = useQueryClient();
  return useMutation<JobRef, Error, { voiceId: string; epochs?: number }>({
    mutationFn: ({ voiceId, epochs }) => api.trainVoice(voiceId, { epochs }),
    onError: fail(getText(requestsText).startTrainingFailed),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.trainedVoices });
      void qc.invalidateQueries({ queryKey: qk.jobs });
    },
  });
}

export function useInstallTrainer() {
  const qc = useQueryClient();
  return useMutation<JobRef, Error, void>({
    mutationFn: () => api.installTrainer(),
    onError: fail(getText(requestsText).startInstallFailed),
    onSuccess: () => void qc.invalidateQueries({ queryKey: qk.trainer }),
  });
}

export function useSeparateSound() {
  const qc = useQueryClient();
  return useMutation<
    JobRef,
    Error,
    { modelId: string; sourceSoundId: string; stems?: StemSelection | null }
  >({
    mutationFn: ({ modelId, sourceSoundId, stems }) =>
      api.separateSound(modelId, sourceSoundId, stems ?? null),
    onError: fail(getText(requestsText).startStemSeparationFailed),
    onSuccess: () => void qc.invalidateQueries({ queryKey: qk.jobs }),
  });
}

export function useSaveStemMix() {
  const qc = useQueryClient();
  return useMutation<Sound, Error, { soundId: string; stems: StemLevel[] }>({
    mutationFn: ({ soundId, stems }) => api.saveStemMix(soundId, stems),
    onError: fail(getText(requestsText).saveMixFailed),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["sounds"] }),
  });
}

export function useDownloadStems() {
  return useMutation<Blob, Error, { soundId: string; stemIds: string[] }>({
    mutationFn: ({ soundId, stemIds }) => api.downloadStems(soundId, stemIds),
    onError: fail(getText(requestsText).downloadStemsFailed),
  });
}

export function useRepaintSound() {
  const qc = useQueryClient();
  return useMutation<JobRef, Error, RepaintRequest>({
    mutationFn: (req) => api.repaintSound({ origin: { source: "app" }, ...req }),
    onError: fail(getText(requestsText).startRepaintFailed),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.health });
    },
  });
}

export function useRevealSound() {
  return useMutation({
    mutationFn: (id: string) => api.revealSound(id),
    onError: fail(getText(requestsText).openFileManagerFailed),
  });
}

export function useSessions(limit = 50): UseQueryResult<Session[]> {
  const hidden = useHiddenFilter("session");
  return useQuery({
    queryKey: qk.sessions,
    queryFn: () => api.listSessions(limit),
    select: hidden && ((s: Session[]) => hidden(s)),
  });
}

export function useSetSessionProject() {
  const qc = useQueryClient();
  return useMutation<Session, Error, { id: string; projectId: string | null }>({
    mutationFn: ({ id, projectId }) => api.setSessionProject(id, projectId),
    onError: fail(getText(requestsText).updateSessionsProjectFailed),
    onSuccess: (session) => {
      void qc.invalidateQueries({ queryKey: qk.sessions });
      void qc.invalidateQueries({ queryKey: qk.session(session.id) });
      void qc.invalidateQueries({ queryKey: qk.projects });
      // Every sound still inheriting from this session just changed project.
      void qc.invalidateQueries({ queryKey: ["sounds"] });
    },
  });
}

/** A session and its sounds go to the trash, with Undo. */
/** Take deleted sounds off every list in memory. Pages of a long list that
 *  don't refresh at once would bring them back. */
function dropSounds(qc: QueryClient, gone: (s: Sound) => boolean) {
  qc.setQueriesData<SoundsPage>({ queryKey: ["sounds"], predicate: ({ queryKey }) => typeof queryKey[1] === "object" }, (page) =>
    page?.items.some(gone) ? { ...page, items: page.items.filter((s) => !gone(s)) } : page,
  );
}

export function useDeleteSession() {
  const qc = useQueryClient();
  const del = async (id: string) => {
    await api.deleteSession(id);
    dropSounds(qc, (s) => s.session_id === id);
  };
  // Its sounds went with it, so every sound-shaped view is stale too.
  return useTrashDelete("session", del, [qk.sessions, ["sounds"], qk.tags, qk.projects], getText(requestsText).deleteSessionFailed);
}

/* ------------------------------------------------------------------- trash */

/**
 * Delete to the server's trash, with Undo on the toast (lib/undo.ts
 * `reversible`). The item leaves every list at once; the request goes now,
 * so Undo works after a reload too, and restores it from the trash. What
 * Undo can't reach, the Trash page can for 30 days.
 */
export function useTrashDelete(
  kind: TrashKind,
  del: (id: string) => Promise<unknown>,
  keys: QueryKey[],
  failure: string,
  /** Close any panel showing the item. */
  closePanel?: (id: string) => void,
) {
  const qc = useQueryClient();
  return (
    item: { id: string; name: string },
    opts?: { description?: string; onUndo?: () => void; onDone?: () => void },
  ) => {
    const hidden = kind as HiddenKind;
    const { hide, show } = useHiddenStore.getState();
    const refresh = () => Promise.all([...keys, qk.trash].map((queryKey) => qc.invalidateQueries({ queryKey })));
    hide(hidden, item.id);
    closePanel?.(item.id);
    void reversible({
      run: async () => {
        try {
          await del(item.id);
        } finally {
          // Shown again once the lists have refetched without it, so it
          // never flickers back in between.
          await refresh().finally(() => show(hidden, item.id));
        }
        opts?.onDone?.();
      },
      message: fmt(getText(requestsText).deleted, { name: item.name }),
      description: opts?.description ?? getText(requestsText).inTrash,
      undo: async () => {
        await api.restoreFromTrash(kind, item.id);
        await refresh();
        opts?.onUndo?.();
      },
      undone: fmt(getText(requestsText).restored, { name: item.name }),
      failure: getText(requestsText).couldNotRestore,
    }).catch((err: unknown) => toast.error(failure, { description: errorMessage(err) }));
  };
}

export function useTrash(): UseQueryResult<TrashList> {
  return useQuery({ queryKey: qk.trash, queryFn: () => api.listTrash() });
}

/** Everything a trash change can touch. */
function useRefreshAfterTrash() {
  const qc = useQueryClient();
  return () => {
    for (const queryKey of [qk.trash, qk.sessions, ["sounds"], qk.tags, qk.projects, qk.stories, ["audiobooks"], ["audiobook"]]) {
      void qc.invalidateQueries({ queryKey });
    }
  };
}

export function useRestoreFromTrash() {
  const refresh = useRefreshAfterTrash();
  return useMutation<void, Error, { kind: TrashKind; id: string; name: string }>({
    mutationFn: ({ kind, id }) => api.restoreFromTrash(kind, id),
    onSuccess: (_v, { name }) => {
      toast.success(fmt(getText(requestsText).restored, { name }));
      refresh();
    },
    onError: fail(getText(requestsText).restoreItFailed),
  });
}

export function usePurgeTrashItem() {
  const refresh = useRefreshAfterTrash();
  return useMutation<void, Error, { kind: TrashKind; id: string }>({
    mutationFn: ({ kind, id }) => api.purgeTrashItem(kind, id),
    onSuccess: refresh,
    onError: fail(getText(requestsText).deleteItFailed),
  });
}

export function useEmptyTrash() {
  const refresh = useRefreshAfterTrash();
  return useMutation<{ deleted: number }, Error, void>({
    mutationFn: () => api.emptyTrash(),
    onSuccess: ({ deleted }) => {
      toast.success(count(getText(requestsText).deletedForGood, deleted));
      refresh();
    },
    onError: fail(getText(requestsText).emptyTrashFailed),
  });
}

/* ----------------------------------------------------------------- stories */

export function useStories(limit = 50): UseQueryResult<Story[]> {
  return useQuery({ queryKey: qk.stories, queryFn: () => api.listStories(limit) });
}

export function useStory(id: string | null): UseQueryResult<Story> {
  return useQuery({
    queryKey: qk.story(id ?? ""),
    queryFn: () => api.getStory(id as string),
    enabled: Boolean(id),
  });
}

export function useCreateStory() {
  const qc = useQueryClient();
  return useMutation<
    Story,
    Error,
    { title?: string | null; projectId?: string | null; builder?: StoryBuilder } | void
  >({
    mutationFn: (args) =>
      api.createStory(args?.title ?? null, args?.projectId ?? null, args?.builder ?? "script"),
    onError: fail(getText(requestsText).createStoryFailed),
    onSuccess: () => void qc.invalidateQueries({ queryKey: qk.stories }),
  });
}

export function useRenameStory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, title }: { id: string; title: string }) => api.renameStory(id, title),
    onError: fail(getText(requestsText).renameStoryFailed),
    onSuccess: (story) => {
      void qc.invalidateQueries({ queryKey: qk.stories });
      void qc.invalidateQueries({ queryKey: qk.story(story.id) });
    },
  });
}

/**
 * The story's default delivery.
 *
 * Optimistic on the story cache rather than waiting for the round trip: these
 * are sliders, and a slider that snaps back for 80ms on every drag reads as
 * broken. The invalidate that follows is what makes a rejected write visible.
 */
export function useSetStoryOptions() {
  const qc = useQueryClient();
  return useMutation<
    Story,
    Error,
    { id: string; options: Record<string, string> },
    { before?: Record<string, string> }
  >({
    mutationFn: ({ id, options }) => api.setStoryOptions(id, options),
    onMutate: async ({ id, options }) => {
      await qc.cancelQueries({ queryKey: qk.story(id), exact: true });
      const before = qc.getQueryData<Story>(qk.story(id))?.request_options;
      qc.setQueryData<Story>(qk.story(id), (prev) =>
        prev ? { ...prev, request_options: options } : prev,
      );
      return { before };
    },
    onError: (err, { id }, context) => {
      // A rejected write has to stop showing; the old value goes back.
      if (context?.before) {
        const before = context.before;
        qc.setQueryData<Story>(qk.story(id), (prev) =>
          prev ? { ...prev, request_options: before } : prev,
        );
      }
      fail(getText(requestsText).saveDeliveryFailed)(err);
    },
    onSettled: (_story, _err, { id }) => {
      void qc.invalidateQueries({ queryKey: qk.story(id), exact: true });
    },
  });
}

export function useDeleteStory() {
  const qc = useQueryClient();
  return useMutation<void, Error, { id: string; deleteSounds?: boolean }>({
    mutationFn: ({ id, deleteSounds }) => api.deleteStory(id, deleteSounds),
    onError: fail(getText(requestsText).deleteStoryFailed),
    onSuccess: (_data, { id, deleteSounds }) => {
      toast.success(getText(requestsText).storyDeleted);
      forgetStoryDevices(id);
      void qc.invalidateQueries({ queryKey: qk.stories });
      // Only the library-shaped views need refreshing when the audio went too.
      if (deleteSounds) {
        void qc.invalidateQueries({ queryKey: ["sounds"] });
        void qc.invalidateQueries({ queryKey: qk.tags });
      }
    },
  });
}

/* ---------------------------------------------------------------- segments */

export function useSegments(storyId: string | null): UseQueryResult<StorySegment[]> {
  return useQuery({
    queryKey: qk.segments(storyId ?? ""),
    queryFn: () => api.listSegments(storyId as string),
    enabled: Boolean(storyId),
  });
}

export function useCreateSegment(storyId: string) {
  const qc = useQueryClient();
  return useMutation<StorySegment, Error, SegmentCreate | void>({
    mutationKey: qk.storyEdits(storyId),
    mutationFn: (req) => api.createSegment(storyId, req ?? {}),
    onError: fail(getText(requestsText).addLineFailed),
    onSettled: () => settleStory(qc, storyId, [qk.stories]),
  });
}

/**
 * Edit a line, script side or timeline side.
 *
 * Optimistic because this is what dragging a clip commits: waiting for a round
 * trip before the clip moves would make the timeline feel like it is fighting
 * the pointer. The cache is patched in place and only reconciled on error.
 */
export function useUpdateSegment(storyId: string) {
  const qc = useQueryClient();
  const key = qk.segments(storyId);
  return useMutation<
    StorySegment,
    Error,
    { id: string; patch: SegmentPatch },
    { before?: Partial<StorySegment> }
  >({
    mutationKey: qk.storyEdits(storyId),
    mutationFn: ({ id, patch }) => api.updateSegment(storyId, id, patch),
    onMutate: async ({ id, patch }) => {
      await qc.cancelQueries({ queryKey: key });
      // Only the fields this edit touched, on only this clip: restoring a
      // whole-list snapshot on failure would also undo every other edit that
      // started after it.
      const current = qc.getQueryData<StorySegment[]>(key)?.find((s) => s.id === id);
      const before = current
        ? (Object.fromEntries(
            Object.keys(patch).map((field) => [field, current[field as keyof StorySegment]]),
          ) as Partial<StorySegment>)
        : undefined;
      // A move re-reads the script, as the server is about to: the line
      // follows its clip in this frame rather than on the refetch.
      const moves =
        current !== undefined &&
        ((patch.start_s !== undefined && patch.start_s !== current.start_s) ||
          (patch.track_index !== undefined && patch.track_index !== current.track_index));
      qc.setQueryData<StorySegment[]>(key, (old) => {
        const next = old?.map((s) => (s.id === id ? { ...s, ...patch } : s));
        return next && moves ? followPlacement(next, id) : next;
      });
      return { before };
    },
    onError: (err, { id }, context) => {
      if (context?.before) {
        const before = context.before;
        qc.setQueryData<StorySegment[]>(key, (old) =>
          old?.map((s) => (s.id === id ? { ...s, ...before } : s)),
        );
      }
      fail(getText(requestsText).updateLineFailed)(err);
    },
    onSettled: () => settleStory(qc, storyId),
  });
}

export function useDeleteSegment(storyId: string) {
  const qc = useQueryClient();
  return useMutation<void, Error, string>({
    mutationKey: qk.storyEdits(storyId),
    mutationFn: (segmentId) => api.deleteSegment(storyId, segmentId),
    onError: fail(getText(requestsText).deleteLineFailed),
    onSettled: () => settleStory(qc, storyId, [qk.stories]),
  });
}

/** Speak one line. Returns a job — the caller watches it with `useJobStream`
 *  and refreshes the segment list when it lands, same as the composer does. */
export function useGenerateSegment(storyId: string) {
  const qc = useQueryClient();
  return useMutation<JobRef, Error, { id: string; req: SegmentGenerate }>({
    mutationFn: ({ id, req }) => api.generateSegment(storyId, id, req),
    onError: fail(getText(requestsText).startReadFailed),
    onSuccess: () => void qc.invalidateQueries({ queryKey: qk.jobs }),
  });
}

export function useSplitSegment(storyId: string) {
  const qc = useQueryClient();
  return useMutation<StorySegment[], Error, { id: string; atS: number }>({
    mutationKey: qk.storyEdits(storyId),
    mutationFn: ({ id, atS }) => api.splitSegment(storyId, id, atS),
    onError: fail(getText(requestsText).splitClipFailed),
    // A split adds a line, so the story's own count moved too.
    onSettled: () => settleStory(qc, storyId, [qk.stories, ["sounds"]]),
  });
}

/** Open a library sound in the studio, optionally splitting it into stems
 *  first. The job's result carries the new story's id. */
export function useStoryFromSound() {
  const qc = useQueryClient();
  return useMutation<
    JobRef,
    Error,
    { soundId: string; separate?: boolean; stems?: StemSelection | null; levels?: StemLevel[] | null }
  >({
    mutationFn: ({ soundId, separate, stems, levels }) =>
      api.storyFromSound(soundId, separate, stems ?? null, levels ?? null),
    onError: fail(getText(requestsText).openThisInTheStudioFailed),
    onSuccess: () => void qc.invalidateQueries({ queryKey: qk.stories }),
  });
}

export function useTracks(storyId: string | null): UseQueryResult<StoryTrack[]> {
  return useQuery({
    queryKey: qk.tracks(storyId ?? ""),
    queryFn: () => api.listTracks(storyId as string),
    enabled: Boolean(storyId),
  });
}

/** Optimistic, like the segment edits: a mute button that waits for a round
 *  trip before it looks pressed reads as a broken button. */
export function useUpdateTrack(storyId: string) {
  const qc = useQueryClient();
  const key = qk.tracks(storyId);
  return useMutation<
    StoryTrack,
    Error,
    { trackIndex: number; patch: TrackPatch },
    { prev?: StoryTrack[] }
  >({
    mutationKey: qk.storyEdits(storyId),
    mutationFn: ({ trackIndex, patch }) => api.updateTrack(storyId, trackIndex, patch),
    onMutate: async ({ trackIndex, patch }) => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<StoryTrack[]>(key);
      qc.setQueryData<StoryTrack[]>(key, (old) => {
        const rows = old ?? [];
        const found = rows.find((t) => t.track_index === trackIndex);
        if (found) return rows.map((t) => (t.track_index === trackIndex ? { ...t, ...patch } : t));
        // A track with no row yet is at defaults — the optimistic row has to
        // stand in for one that does not exist server-side either.
        return [
          ...rows,
          {
            story_id: storyId, track_index: trackIndex,
            name: null, muted: false, soloed: false, gain_db: 0, devices: [], duck: null, speech: null,
            ...patch,
          },
        ];
      });
      return { prev };
    },
    onError: (err, _vars, context) => {
      if (context?.prev) qc.setQueryData(key, context.prev);
      fail(getText(requestsText).updateTrackFailed)(err);
    },
    onSettled: () => settleStory(qc, storyId),
  });
}

/** Removing a lane takes its clips, so both queries go stale. */
export function useDeleteTrack(storyId: string) {
  const qc = useQueryClient();
  return useMutation<{ removed_clips: number }, Error, number>({
    mutationKey: qk.storyEdits(storyId),
    mutationFn: (trackIndex) => api.deleteTrack(storyId, trackIndex),
    onError: fail(getText(requestsText).removeTrackFailed),
    // The caller says what went, with Undo (`timelineEdits.removeTrack`).
    onSettled: () => settleStory(qc, storyId, [qk.stories]),
  });
}

/** Put a removed lane back at its index; see `api.insertTrack`. */
export function useInsertTrack(storyId: string) {
  const qc = useQueryClient();
  return useMutation<StoryTrack, Error, { trackIndex: number; patch: TrackPatch }>({
    mutationKey: qk.storyEdits(storyId),
    mutationFn: ({ trackIndex, patch }) => api.insertTrack(storyId, trackIndex, patch),
    onError: fail(getText(requestsText).putTrackBackFailed),
    onSettled: () => settleStory(qc, storyId, [qk.stories]),
  });
}

export function useExportStory(storyId: string) {
  return useMutation<JobRef, Error, { mastering: MasterSettings | null; file?: string }>({
    mutationFn: ({ mastering, file }) => api.exportStory(storyId, mastering, file),
    // Here rather than at the call, which is forgotten when the studio closes.
    onSuccess: (ref) => useExportStore.getState().track(storyId, ref.job_id),
    onError: fail(getText(requestsText).startExportFailed),
  });
}

/** To the trash, with Undo (see `useTrashDelete`). */
export function useDeleteSound() {
  const qc = useQueryClient();
  const del = async (id: string) => {
    await api.deleteSound(id);
    dropSounds(qc, (s) => s.id === id);
  };
  return useTrashDelete("sound", del, [["sounds"], qk.tags, qk.sessions], getText(requestsText).deleteSoundFailed, (id) => {
    if (useDock.getState().isOpen("sound", id)) useDock.getState().close();
  });
}

/**
 * Delete with Undo instead of "Are you sure?": the item leaves every list at
 * once, and the request goes when the toast closes (see lib/undo.ts).
 */
export function useDeleteWithUndo(
  kind: HiddenKind,
  del: (id: string) => Promise<unknown>,
  keys: QueryKey[],
  failure: string,
  /** Close any panel showing the item. */
  closePanel?: (id: string) => void,
) {
  const qc = useQueryClient();
  return (
    item: { id: string; name: string },
    opts?: { description?: string; onUndo?: () => void },
  ) => {
    const { hide, show } = useHiddenStore.getState();
    undoable({
      message: fmt(getText(requestsText).deleted, { name: item.name }),
      description: opts?.description,
      apply: () => {
        hide(kind, item.id);
        closePanel?.(item.id);
      },
      revert: () => {
        show(kind, item.id);
        opts?.onUndo?.();
      },
      commit: () => del(item.id),
      done: () =>
        void Promise.all(keys.map((queryKey) => qc.invalidateQueries({ queryKey }))).finally(() =>
          show(kind, item.id),
        ),
      failure,
    });
  };
}

export function useProjects(): UseQueryResult<Project[]> {
  const hidden = useHiddenFilter("project");
  return useQuery({ queryKey: qk.projects, queryFn: () => api.listProjects(), select: hidden && ((p: Project[]) => hidden(p)) });
}

export function useCreateProject() {
  const qc = useQueryClient();
  return useMutation<Project, Error, string>({
    mutationFn: (name) => api.createProject(name),
    onError: fail(getText(requestsText).createProjectFailed),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.projects });
    },
  });
}

export function useDeleteProject() {
  // Its sounds are only unfiled, not gone, but any view scoped to this
  // project (or showing project membership) is stale either way.
  return useDeleteWithUndo("project", (id) => api.deleteProject(id), [qk.projects, ["sounds"]], getText(requestsText).deleteProjectFailed);
}

/* --------------------------------------------------------------- profiles */

export function useProfiles(): UseQueryResult<ProfileList> {
  return useQuery({ queryKey: qk.profiles, queryFn: () => api.listProfiles() });
}

export function useCreateProfile() {
  const qc = useQueryClient();
  return useMutation<Profile, Error, string>({
    mutationFn: (name) => api.createProfile(name),
    onError: fail(getText(requestsText).createProfileFailed),
    onSuccess: (profile) => {
      void qc.invalidateQueries({ queryKey: qk.profiles });
      // Deliberately not a switch — see `createProfile` in the API client.
      toast.success(fmt(getText(requestsText).created, { name: profile.name }));
    },
  });
}

export function useRenameProfile() {
  const qc = useQueryClient();
  return useMutation<Profile, Error, { id: string; name: string }>({
    mutationFn: ({ id, name }) => api.renameProfile(id, name),
    onError: fail(getText(requestsText).renameProfileFailed),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.profiles });
    },
  });
}

export function useDeleteProfile() {
  const qc = useQueryClient();
  return useMutation<void, Error, { id: string; deleteData: boolean }>({
    mutationFn: ({ id, deleteData }) => api.deleteProfile(id, deleteData),
    onError: fail(getText(requestsText).deleteProfileFailed),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.profiles });
      toast.success(getText(requestsText).profileDeleted);
    },
  });
}

/**
 * Switch the server to another profile, then reload the page.
 *
 * A reload rather than a cache invalidation on purpose. Every library id in
 * the app — the open session, the story being edited, the sound in the player,
 * the SSE streams watching all three — belongs to the profile that was open,
 * and none of them exist in the new one. Clearing the query cache would leave
 * the Zustand stores and the audio element holding them anyway; a reload is
 * the one move that drops the lot, and on a local server it costs a blink.
 */
export function useActivateProfile() {
  return useMutation<ProfileList, Error, string>({
    mutationFn: (id) => api.activateProfile(id),
    onError: fail(getText(requestsText).switchProfileFailed),
    onSuccess: () => {
      // Land on the dashboard rather than reloading into, say, a story that
      // only existed in the profile we just left.
      window.location.hash = "#/dashboard";
      window.location.reload();
    },
  });
}

/** After a settings save: the setup decides capabilities and which models list. */
export function afterSettingsSaved(qc: ReturnType<typeof useQueryClient>, patch: SettingsPatch): void {
  void qc.invalidateQueries({ queryKey: qk.update });
  if ("setup" in patch || "setup_include_local" in patch) {
    void qc.invalidateQueries({ queryKey: qk.capabilities });
    void qc.invalidateQueries({ queryKey: qk.models });
  }
}

export function useUpdateSettings() {
  const qc = useQueryClient();
  return useMutation<Settings, Error, SettingsPatch>({
    mutationFn: (patch) => api.updateSettings(patch),
    onError: fail(getText(requestsText).saveSettingsFailed),
    onSuccess: (next, patch) => {
      qc.setQueryData(qk.settings, next);
      // Turning the check on or off changes what the update row may show.
      afterSettingsSaved(qc, patch);
      toast.success(getText(requestsText).settingsSaved);
    },
  });
}
