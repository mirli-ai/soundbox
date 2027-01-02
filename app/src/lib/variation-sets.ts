/**
 * Variation sets: the client for `server/src/routes/variation-sets.ts`, and its
 * stand-in under `VITE_MOCK=1`.
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { getText } from "@/i18n/app";
import { requestsText } from "@/i18n/en/app/requests";
import { errorMessage, IS_MOCK, request, type Sound } from "@/lib/api";
import { useDeleteWithUndo } from "@/lib/queries";
import { useHiddenFilter } from "@/lib/undo";
import { mockVariationSetApi } from "@/lib/variation-sets-mock";

export const VARIATION_MODES = ["shuffle", "random", "sequence"] as const;
export type VariationMode = (typeof VARIATION_MODES)[number];

export interface VariationPlayback {
  mode: VariationMode;
  /** Each play is shifted by up to this much, up or down. */
  pitch_semitones: number;
  volume_db: number;
}

interface SetBase extends VariationPlayback {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

/** As the list has it. */
export type VariationSetInfo = SetBase & { sound_ids: string[] };
export type VariationSet = SetBase & { sounds: Sound[] };

export type VariationSetPatch = Partial<VariationPlayback> & { name?: string; sound_ids?: string[] };

/** As the server has it: longer sounds are refused. */
export const MAX_VARIANT_SOURCE_S = 60;

export interface VariantRequest {
  count: number;
  pitch_semitones: number;
  volume_db: number;
  tone_db: number;
}

export interface VariationSetApi {
  list(): Promise<VariationSetInfo[]>;
  get(id: string): Promise<VariationSet>;
  create(name: string, soundIds: string[]): Promise<VariationSet>;
  update(id: string, patch: VariationSetPatch): Promise<VariationSet>;
  add(id: string, soundIds: string[]): Promise<VariationSet>;
  remove(id: string): Promise<void>;
  makeVariants(soundId: string, req: VariantRequest): Promise<{ set: VariationSet; variants: { sound: Sound }[] }>;
}

const at = (id: string): string => `/api/variation-sets/${encodeURIComponent(id)}`;
const send = (method: string, body?: object): RequestInit => ({ method, body: body && JSON.stringify(body) });

const httpApi: VariationSetApi = {
  list: () => request("/api/variation-sets"),
  get: (id) => request(at(id)),
  create: (name, sound_ids) => request("/api/variation-sets", send("POST", { name, sound_ids })),
  update: (id, patch) => request(at(id), send("PATCH", patch)),
  add: (id, sound_ids) => request(`${at(id)}/sounds`, send("POST", { sound_ids })),
  remove: (id) => request(at(id), send("DELETE")),
  makeVariants: (soundId, req) => request(`/api/sounds/${encodeURIComponent(soundId)}/variants`, send("POST", req)),
};

const api: VariationSetApi = IS_MOCK ? mockVariationSetApi : httpApi;

/** Under "sounds", so that whatever refreshes the library refreshes these: a
 *  set shows its sounds. */
const SETS = ["sounds", "variation-sets"] as const;
const one = (id: string) => [...SETS, id] as const;

const say = (title: string) => (e: unknown) => void toast.error(title, { description: errorMessage(e) });

export function useVariationSets() {
  const hidden = useHiddenFilter("variation-set");
  return useQuery({ queryKey: SETS, queryFn: api.list, select: hidden && ((s: VariationSetInfo[]) => hidden(s)) });
}

export function useVariationSet(id: string) {
  const hidden = useHiddenFilter("sound");
  return useQuery({
    queryKey: one(id),
    queryFn: () => api.get(id),
    select: hidden && ((s: VariationSet) => ({ ...s, sounds: hidden(s.sounds) })),
  });
}

/** Put sounds in a set: an existing one, or a new one by name. */
export function useAddToSet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ to, soundIds }: { to: { id: string } | { name: string }; soundIds: string[] }) =>
      "id" in to ? api.add(to.id, soundIds) : api.create(to.name, soundIds),
    onError: say(getText(requestsText).saveSetFailed),
    onSuccess: () => void qc.invalidateQueries({ queryKey: SETS }),
  });
}

export function useUpdateSet(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: VariationSetPatch) => api.update(id, patch),
    // Shown at once, so a control never jumps back while the request is out.
    onMutate: async (patch) => {
      await qc.cancelQueries({ queryKey: one(id) });
      const before = qc.getQueryData<VariationSet>(one(id));
      if (before) {
        const { sound_ids, ...rest } = patch;
        const sounds = sound_ids
          ? sound_ids.flatMap((s) => before.sounds.find((x) => x.id === s) ?? [])
          : before.sounds;
        qc.setQueryData<VariationSet>(one(id), { ...before, ...rest, sounds });
      }
    },
    onError: say(getText(requestsText).saveSetFailed),
    onSettled: () => void qc.invalidateQueries({ queryKey: SETS }),
  });
}

export function useDeleteSet() {
  return useDeleteWithUndo("variation-set", api.remove, [SETS], getText(requestsText).deleteSetFailed);
}

export function useMakeVariants() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ soundId, req }: { soundId: string; req: VariantRequest }) => api.makeVariants(soundId, req),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["sounds"] });
      void qc.invalidateQueries({ queryKey: ["tags"] });
    },
  });
}
