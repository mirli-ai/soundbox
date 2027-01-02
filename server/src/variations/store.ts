/**
 * Variation sets: takes of one sound that a game plays at random, so that a
 * footstep or a shot never sounds the same twice in a row.
 *
 * A set holds no audio. It is an ordered list of library sounds and how to play
 * them. A sound can be in several sets, and a deleted one leaves them all.
 */

import type { Database as Sqlite } from "better-sqlite3";
import { z } from "zod";

import { ModelError } from "../errors.js";

export const MAX_SET_SOUNDS = 200;

export const VARIATION_MODES = ["shuffle", "random", "sequence"] as const;

export const variationPlaybackSchema = z.object({
  /** shuffle: any but the one just played. random: any. sequence: in order. */
  mode: z.enum(VARIATION_MODES),
  /** Each play is shifted by up to this much, up or down. */
  pitch_semitones: z.number().min(0).max(12),
  volume_db: z.number().min(0).max(12),
});

export type VariationPlayback = z.infer<typeof variationPlaybackSchema>;

const DEFAULT_PLAYBACK: VariationPlayback = { mode: "shuffle", pitch_semitones: 0, volume_db: 0 };

export interface VariationSet extends VariationPlayback {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
  /** In order, without any in the trash. */
  sound_ids: string[];
}

export type VariationSetPatch = Partial<VariationPlayback> & { name?: string; sound_ids?: string[] };

type Row = Omit<VariationSet, "sound_ids">;

function roomFor(members: number): void {
  if (members > MAX_SET_SOUNDS) throw new ModelError(`A set holds up to ${MAX_SET_SOUNDS} sounds, with any in the trash.`);
}

export class VariationSetStore {
  constructor(
    private readonly conn: Sqlite,
    private readonly newId: () => string,
    private readonly now: () => string,
    /** SQL that is true for a sound outside the trash; see `Database.visibleSound`. */
    private readonly visible: (alias: string) => string,
  ) {
    conn.exec(`
CREATE TABLE IF NOT EXISTS variation_sets (
    id              TEXT PRIMARY KEY,
    name            TEXT NOT NULL,
    mode            TEXT NOT NULL,
    pitch_semitones REAL NOT NULL,
    volume_db       REAL NOT NULL,
    created_at      TEXT NOT NULL,
    updated_at      TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS variation_set_sounds (
    set_id   TEXT NOT NULL REFERENCES variation_sets(id) ON DELETE CASCADE,
    sound_id TEXT NOT NULL REFERENCES sounds(id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    PRIMARY KEY (set_id, sound_id)
);
CREATE INDEX IF NOT EXISTS idx_variation_set_sounds_sound ON variation_set_sounds(sound_id);
`);
  }

  list(): VariationSet[] {
    const rows = this.conn.prepare("SELECT * FROM variation_sets ORDER BY updated_at DESC, rowid DESC").all() as Row[];
    return rows.map((r) => this.withSounds(r));
  }

  get(id: string): VariationSet | null {
    const row = this.conn.prepare("SELECT * FROM variation_sets WHERE id=?").get(id) as Row | undefined;
    return row ? this.withSounds(row) : null;
  }

  create(name: string, soundIds: string[], playback: Partial<VariationPlayback> = {}): VariationSet {
    const id = this.newId();
    const at = this.now();
    const p = { ...DEFAULT_PLAYBACK, ...playback };
    this.conn.transaction(() => {
      this.conn
        .prepare(
          `INSERT INTO variation_sets (id, name, mode, pitch_semitones, volume_db, created_at, updated_at)
           VALUES (?,?,?,?,?,?,?)`,
        )
        .run(id, name, p.mode, p.pitch_semitones, p.volume_db, at, at);
      this.place(id, soundIds);
    })();
    return this.get(id)!;
  }

  update(id: string, patch: VariationSetPatch): VariationSet | null {
    const current = this.get(id);
    if (!current) return null;
    const next = { ...current, ...patch };
    this.conn.transaction(() => {
      this.conn
        .prepare("UPDATE variation_sets SET name=?, mode=?, pitch_semitones=?, volume_db=?, updated_at=? WHERE id=?")
        .run(next.name, next.mode, next.pitch_semitones, next.volume_db, this.now(), id);
      if (patch.sound_ids) {
        // A member in the trash isn't in anyone's list, so a new list can't
        // mean to drop it. It stays, at the end, for when it is restored.
        const shown = new Set(current.sound_ids);
        const hidden = this.allMembers(id).filter((s) => !shown.has(s));
        roomFor(new Set([...patch.sound_ids, ...hidden]).size);
        this.conn.prepare("DELETE FROM variation_set_sounds WHERE set_id=?").run(id);
        this.place(id, [...patch.sound_ids, ...hidden]);
      }
    })();
    return this.get(id);
  }

  /** Put sounds at the end. One already in the set stays where it is. */
  add(id: string, soundIds: string[]): VariationSet | null {
    if (!this.get(id)) return null;
    this.checkRoom(id, soundIds);
    this.conn.transaction(() => {
      this.place(id, soundIds);
      this.conn.prepare("UPDATE variation_sets SET updated_at=? WHERE id=?").run(this.now(), id);
    })();
    return this.get(id);
  }

  /** Throws when these would take the set past its limit. */
  checkRoom(id: string, soundIds: string[], more = 0): void {
    roomFor(new Set([...this.allMembers(id), ...soundIds]).size + more);
  }

  /** The set only; its sounds stay in the library. */
  delete(id: string): boolean {
    return this.conn.prepare("DELETE FROM variation_sets WHERE id=?").run(id).changes > 0;
  }

  private allMembers(id: string): string[] {
    const rows = this.conn
      .prepare("SELECT sound_id FROM variation_set_sounds WHERE set_id=? ORDER BY position")
      .all(id) as { sound_id: string }[];
    return rows.map((r) => r.sound_id);
  }

  /** After whatever is there: a purged member leaves a gap in the positions. */
  private place(id: string, soundIds: string[]): void {
    const { next } = this.conn
      .prepare("SELECT COALESCE(MAX(position) + 1, 0) AS next FROM variation_set_sounds WHERE set_id=?")
      .get(id) as { next: number };
    const put = this.conn.prepare(
      `INSERT INTO variation_set_sounds (set_id, sound_id, position) VALUES (?,?,?)
       ON CONFLICT (set_id, sound_id) DO NOTHING`,
    );
    soundIds.forEach((soundId, i) => put.run(id, soundId, next + i));
  }

  private withSounds(row: Row): VariationSet {
    const members = this.conn
      .prepare(
        `SELECT m.sound_id FROM variation_set_sounds m JOIN sounds s ON s.id = m.sound_id
          WHERE m.set_id=? AND ${this.visible("s")} ORDER BY m.position`,
      )
      .all(row.id) as { sound_id: string }[];
    return { ...row, sound_ids: members.map((m) => m.sound_id) };
  }
}
