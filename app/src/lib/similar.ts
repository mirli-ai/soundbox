/** Similar sounds: the client for `server/src/routes/similar.ts`, and its stand-in under `VITE_MOCK=1`. */

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { IS_MOCK, request, type Sound } from "@/lib/api";
import { mockApi } from "@/lib/mock";
import { useHiddenFilter } from "@/lib/undo";

export interface SimilarResult {
  /** False for silence and files that can't be read. */
  comparable: boolean;
  /** Sounds in the library not compared yet. */
  pending: number;
  items: { distance: number; sound: Sound }[];
}

const LIMIT = 50;

/** The mock can't listen: sounds of about the same length stand in. */
async function mockSimilar(id: string): Promise<SimilarResult> {
  const source = await mockApi.getSound(id);
  const { items } = await mockApi.listSounds({ limit: 200 });
  const near = items
    .filter((s) => s.id !== id && s.model === source.model)
    .map((sound) => ({ sound, distance: Math.abs(Math.log2(sound.duration_s / source.duration_s)) }))
    .sort((a, b) => a.distance - b.distance);
  return { comparable: true, pending: 0, items: near.slice(0, LIMIT) };
}

/** Asks again while the server is still working through the library. */
export function useSimilarSounds(id: string, related: boolean) {
  const hidden = useHiddenFilter("sound");
  return useQuery({
    // Under "sounds", so that whatever refreshes the library refreshes this.
    queryKey: ["sounds", "similar", id, related],
    queryFn: () =>
      IS_MOCK
        ? mockSimilar(id)
        : request<SimilarResult>(`/api/sounds/${encodeURIComponent(id)}/similar?limit=${LIMIT}&related=${related}`),
    placeholderData: keepPreviousData,
    refetchInterval: (query) => (query.state.data?.pending ? 2000 : false),
    select:
      hidden &&
      ((r: SimilarResult) => {
        const shown = new Set(hidden(r.items.map((i) => i.sound)));
        return { ...r, items: r.items.filter((i) => shown.has(i.sound)) };
      }),
  });
}
