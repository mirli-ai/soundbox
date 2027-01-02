/** In-memory variation sets for `VITE_MOCK=1`. */

import { mockApi } from "@/lib/mock";
import type { VariationSet, VariationSetApi, VariationSetInfo } from "@/lib/variation-sets";

const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

let sets: VariationSetInfo[] = [];

const find = (id: string): VariationSetInfo => {
  const set = sets.find((s) => s.id === id);
  if (!set) throw new Error("Set not found");
  return set;
};

async function full({ sound_ids, ...set }: VariationSetInfo): Promise<VariationSet> {
  const found = await Promise.all(sound_ids.map((id) => mockApi.getSound(id).catch(() => null)));
  return { ...set, sounds: found.filter((s) => s !== null) };
}

const save = (next: VariationSetInfo): Promise<VariationSet> => {
  const saved = { ...next, updated_at: new Date().toISOString() };
  sets = [saved, ...sets.filter((s) => s.id !== next.id)];
  return full(saved);
};

export const mockVariationSetApi: VariationSetApi = {
  async list() {
    await wait(80);
    return sets;
  },
  async get(id) {
    await wait(80);
    return full(find(id));
  },
  async create(name, soundIds) {
    await wait(80);
    const now = new Date().toISOString();
    return save({
      id: crypto.randomUUID(),
      name,
      mode: "shuffle",
      pitch_semitones: 0,
      volume_db: 0,
      created_at: now,
      updated_at: now,
      sound_ids: soundIds,
    });
  },
  async update(id, patch) {
    await wait(80);
    return save({ ...find(id), ...patch });
  },
  async add(id, soundIds) {
    await wait(80);
    const set = find(id);
    return save({ ...set, sound_ids: [...new Set([...set.sound_ids, ...soundIds])] });
  },
  async remove(id) {
    await wait(80);
    sets = sets.filter((s) => s.id !== id);
  },
  async makeVariants(soundId, req) {
    const source = await mockApi.getSound(soundId);
    const base = source.name.replace(/ \((?:variant|variation) \d+\)$/, "");
    const variants = [];
    for (let i = 0; i < req.count; i++) {
      const at = req.count === 1 ? 1 : (2 * i) / (req.count - 1) - 1;
      const made = await mockApi.editSound(soundId, { op: "pitch", semitones: at * req.pitch_semitones });
      variants.push({ sound: await mockApi.updateSound(made.id, { name: `${base} (variation ${i + 1})` }) });
    }
    const set = await this.create(base, [source.id, ...variants.map((v) => v.sound.id)]);
    return { set, variants };
  },
};
