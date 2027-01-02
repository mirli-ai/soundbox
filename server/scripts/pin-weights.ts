/**
 * Write src/models/weight_pins.json: the commit, size and digest of every file
 * the shipped catalogues download from Hugging Face. Reads listings only, no
 * weights. A gated repo hides its digests (Hugging Face masks them with
 * asterisks), so it gets no pins and can't come from a mirror unless
 * huggingface.co is there to ask with a token. Run it after adding or changing a catalogue entry:
 *
 *   npx tsx server/scripts/pin-weights.ts
 */

import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { IMAGE_MODELS } from "../src/image/catalog.js";
import { CATALOG_EXTRA, MODELS, rglobMatcher } from "../src/models/audiocpp.js";
import { HUB_ORIGIN } from "../src/models/hub.js";
import { LLM_MODELS, TRANSLATION_MODEL } from "../src/models/llmCatalog.js";

interface TreeEntry {
  type: string;
  path: string;
  size: number;
  oid: string;
  lfs?: { oid: string; size: number };
}

const globs = new Map<string, Set<string>>();
const want = (repo: string, patterns: string[]) => {
  const set = globs.get(repo) ?? new Set<string>();
  patterns.forEach((p) => set.add(p));
  globs.set(repo, set);
};
for (const m of [...MODELS, ...CATALOG_EXTRA]) want(m.hf_repo, m.weights_glob);
for (const m of [...LLM_MODELS, TRANSLATION_MODEL]) want(m.hf_repo, [m.filename]);
for (const m of IMAGE_MODELS) want(m.hf_repo, m.files.map((f) => f.path));

async function json(url: string): Promise<{ body: unknown; next: string | null }> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const next = /<([^>]+)>;\s*rel="next"/.exec(res.headers.get("link") ?? "");
  return { body: await res.json(), next: next ? next[1]! : null };
}

const pins: Record<string, { revision: string; files: Record<string, [number, string]> }> = {};
for (const repo of [...globs.keys()].sort()) {
  const revision = ((await json(`${HUB_ORIGIN}/api/models/${repo}`)).body as { sha: string }).sha;
  const match = rglobMatcher([...globs.get(repo)!]);
  const files: [string, [number, string]][] = [];
  let url: string | null = `${HUB_ORIGIN}/api/models/${repo}/tree/${revision}?recursive=true`;
  while (url) {
    const page = await json(url);
    for (const f of page.body as TreeEntry[]) {
      if (f.type !== "file" || !match(f.path)) continue;
      if (f.lfs && !/^[0-9a-f]{64}$/.test(f.lfs.oid)) {
        console.warn(`${repo}/${f.path}: digest hidden, not pinned`);
        continue;
      }
      files.push([f.path, [f.lfs?.size ?? f.size, f.lfs ? `sha256:${f.lfs.oid}` : `git:${f.oid}`]]);
    }
    url = page.next;
  }
  if (files.length === 0) continue;
  pins[repo] = { revision, files: Object.fromEntries(files.sort(([a], [b]) => (a < b ? -1 : 1))) };
  console.log(`${repo}: ${files.length} files at ${revision.slice(0, 12)}`);
}

writeFileSync(
  fileURLToPath(new URL("../src/models/weight_pins.json", import.meta.url)),
  `${JSON.stringify(pins, null, 1).replace(/\[\s+(\d+),\s+("[^"]+")\s+\]/g, "[$1, $2]")}\n`,
);
