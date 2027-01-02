/**
 * A story's picture: the video it is scored to, and the named markers on it.
 *
 * A story has at most one attached video. Taking one off (or replacing it)
 * only stamps `removed_at`, and keeps the clips of its original sound beside
 * it, so undo can put the video and its sound back. `sweep` in ./service.ts
 * deletes what has been off for a day.
 */

import type { Database, Statement } from "better-sqlite3";

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS story_videos (
    id              TEXT PRIMARY KEY,
    story_id        TEXT NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
    name            TEXT NOT NULL,
    -- Bare filename in <profile>/videos/.
    filename        TEXT NOT NULL,
    mime            TEXT NOT NULL,
    size_bytes      INTEGER NOT NULL,
    duration_s      REAL NOT NULL,
    width           INTEGER NOT NULL,
    height          INTEGER NOT NULL,
    fps             REAL,
    codec           TEXT NOT NULL,
    has_audio       INTEGER NOT NULL DEFAULT 0,
    -- The library sound its own audio became. Not a foreign key: deleting
    -- that sound is fine, and the id still says it was taken out once.
    audio_sound_id  TEXT,
    created_at      TEXT NOT NULL,
    removed_at      TEXT,
    -- The original-sound clips and lanes taken off with it (TakenOff).
    removed_clips   TEXT,
    -- The video it took over from.
    replaces        TEXT
);
CREATE INDEX IF NOT EXISTS idx_story_videos_story ON story_videos(story_id);

CREATE TABLE IF NOT EXISTS story_markers (
    id         TEXT PRIMARY KEY,
    story_id   TEXT NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
    at_s       REAL NOT NULL,
    name       TEXT NOT NULL,
    created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_story_markers_story ON story_markers(story_id, at_s);
`;

export interface VideoRow {
  id: string;
  story_id: string;
  name: string;
  filename: string;
  mime: string;
  size_bytes: number;
  duration_s: number;
  width: number;
  height: number;
  fps: number | null;
  codec: string;
  has_audio: number;
  audio_sound_id: string | null;
  created_at: string;
  removed_at: string | null;
  removed_clips: string | null;
  replaces: string | null;
}

export interface StoryMarker {
  id: string;
  story_id: string;
  at_s: number;
  name: string;
}

type Row = Record<string, string | number | null>;
type SegmentRow = Row & { id: string; sound_id: string; track_index: number };

/** What came off the timeline with a video, for `removed_clips`. */
interface TakenOff {
  clips: SegmentRow[];
  /** The lanes those clips left empty. */
  tracks: Row[];
  /** See `oweClip`. */
  owed?: boolean;
}

export class StoryVideoStore {
  private readonly stmts = new Map<string, Statement>();

  constructor(
    private readonly conn: Database,
    private readonly now: () => string,
  ) {
    conn.exec(SCHEMA);
    const columns = conn.pragma("table_info(story_videos)") as { name: string }[];
    if (!columns.some((c) => c.name === "replaces")) conn.exec("ALTER TABLE story_videos ADD COLUMN replaces TEXT");
  }

  private prep(sql: string): Statement {
    let stmt = this.stmts.get(sql);
    if (!stmt) this.stmts.set(sql, (stmt = this.conn.prepare(sql)));
    return stmt;
  }

  /** The video attached to a story now. */
  current(storyId: string): VideoRow | null {
    return (this.prep("SELECT * FROM story_videos WHERE story_id=? AND removed_at IS NULL").get(storyId) ??
      null) as VideoRow | null;
  }

  get(storyId: string, videoId: string): VideoRow | null {
    return (this.prep("SELECT * FROM story_videos WHERE id=? AND story_id=?").get(videoId, storyId) ??
      null) as VideoRow | null;
  }

  /** Attach a new video, taking off the one that was there. */
  attach(row: Omit<VideoRow, "created_at" | "removed_at" | "removed_clips" | "audio_sound_id" | "replaces">): VideoRow {
    this.conn.transaction(() => {
      const replaces = this.current(row.story_id)?.id ?? null;
      this.takeOff(row.story_id);
      this.prep(
        `INSERT INTO story_videos (id, story_id, name, filename, mime, size_bytes, duration_s,
             width, height, fps, codec, has_audio, created_at, replaces)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      ).run(
        row.id, row.story_id, row.name, row.filename, row.mime, row.size_bytes, row.duration_s,
        row.width, row.height, row.fps, row.codec, row.has_audio, this.now(), replaces,
      );
      this.touch(row.story_id);
    })();
    return this.current(row.story_id)!;
  }

  /** Take the video off, with the clips of its original sound. */
  detach(storyId: string): boolean {
    return this.conn.transaction(() => {
      const removed = this.takeOff(storyId);
      if (removed) this.touch(storyId);
      return removed;
    })();
  }

  private takeOff(storyId: string): boolean {
    const video = this.current(storyId);
    if (video === null) return false;
    // Splitting, cleaning or separating the original sound puts a new sound in
    // its place, so go by descent. Music generated from it is the user's own.
    const clips = video.audio_sound_id
      ? (this.prep(
          `WITH RECURSIVE own(id) AS (
             SELECT ? UNION SELECT s.id FROM sounds s JOIN own ON s.parent_id = own.id WHERE s.edit IS NULL
           )
           SELECT * FROM story_segments WHERE story_id=? AND sound_id IN (SELECT id FROM own) ORDER BY position`,
        ).all(video.audio_sound_id, storyId) as SegmentRow[])
      : [];
    for (const clip of clips) this.prep("DELETE FROM story_segments WHERE id=?").run(clip.id);
    if (clips.length > 0) this.renumber(storyId);
    const tracks: Row[] = [];
    for (const lane of new Set(clips.map((c) => c.track_index))) {
      if (this.prep("SELECT 1 FROM story_segments WHERE story_id=? AND track_index=?").get(storyId, lane)) continue;
      const track = this.prep("SELECT * FROM story_tracks WHERE story_id=? AND track_index=?").get(storyId, lane);
      if (!track) continue;
      tracks.push(track as Row);
      this.prep("DELETE FROM story_tracks WHERE story_id=? AND track_index=?").run(storyId, lane);
    }
    this.prep("UPDATE story_videos SET removed_at=?, removed_clips=? WHERE id=?").run(
      this.now(),
      JSON.stringify({ clips, tracks } satisfies TakenOff),
      video.id,
    );
    return true;
  }

  /**
   * Put a video back, with its original-sound clips under the ids they had,
   * so the studio's other undo steps still find them. Whatever is attached
   * now comes off first. False when there is no such video any more.
   */
  restore(storyId: string, videoId: string): boolean {
    return this.conn.transaction(() => {
      const video = this.get(storyId, videoId);
      if (video === null) return false;
      if (video.removed_at === null) return true;
      this.takeOff(storyId);
      const { clips, tracks } = JSON.parse(video.removed_clips ?? '{"clips":[],"tracks":[]}') as TakenOff;
      const kept = clips.filter((c) => this.soundExists(c.sound_id));
      for (const track of tracks) this.putBack("story_tracks", track);
      for (const clip of kept) this.putBack("story_segments", clip);
      // Its sound was deleted meanwhile: have it taken out of the video again.
      if (clips.length > 0 && kept.length === 0) {
        this.forgetAudio(videoId);
      }
      this.renumber(storyId);
      this.prep("UPDATE story_videos SET removed_at=NULL, removed_clips=NULL WHERE id=?").run(videoId);
      this.touch(storyId);
      return true;
    })();
  }

  private putBack(table: "story_tracks" | "story_segments", row: Row): void {
    const columns = Object.keys(row);
    this.prep(
      `INSERT OR IGNORE INTO ${table} (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`,
    ).run(...columns.map((c) => row[c]));
  }

  /** In the library, and not in its trash. */
  soundExists(soundId: string): boolean {
    return this.prep("SELECT 1 FROM sounds WHERE id=? AND deleted_at IS NULL").get(soundId) !== undefined;
  }

  private renumber(storyId: string): void {
    const ids = this.prep("SELECT id FROM story_segments WHERE story_id=? ORDER BY position, start_s").all(
      storyId,
    ) as { id: string }[];
    ids.forEach(({ id }, i) => this.prep("UPDATE story_segments SET position=? WHERE id=?").run(i, id));
  }

  /**
   * How the original sound of the video this one replaced was mixed: its lane
   * and that lane's settings, for the new one to take over. Null when `video`
   * replaced nothing, or nothing it replaced had its sound on the timeline.
   */
  replaced(video: VideoRow): { lane: number; track: Row | null; gain_db: number; muted: boolean } | null {
    const before = video.replaces === null ? null : this.get(video.story_id, video.replaces);
    if (!before?.removed_clips) return null;
    const { clips, tracks, owed } = JSON.parse(before.removed_clips) as TakenOff;
    // Taken off before its sound was placed: go by the one it took over from.
    if (before.audio_sound_id === null || owed) return this.replaced(before);
    const clip = clips.find((c) => !c.muted) ?? clips[0];
    // Its clips had all been deleted: the new sound comes in silent.
    if (!clip) return { lane: -1, track: null, gain_db: 0, muted: true };
    const track = tracks.find((t) => t.track_index === clip.track_index)
      ?? (this.prep("SELECT * FROM story_tracks WHERE story_id=? AND track_index=?").get(
        video.story_id, clip.track_index,
      ) as Row | undefined);
    return {
      lane: clip.track_index,
      track: track ?? null,
      gain_db: Number(clip.gain_db ?? 0),
      muted: Boolean(clip.muted),
    };
  }

  /** Give a lane the settings another one had. */
  copyTrack(track: Row, lane: number): void {
    this.putBack("story_tracks", { ...track, track_index: lane });
  }

  /** The sound was ready only after its video came off: `restore` is to say
   *  that it still has to be placed. */
  oweClip(video: VideoRow): void {
    const taken = JSON.parse(video.removed_clips ?? '{"clips":[],"tracks":[]}') as TakenOff;
    this.prep("UPDATE story_videos SET removed_clips=? WHERE id=?").run(JSON.stringify({ ...taken, owed: true }), video.id);
  }

  /** Whether putting this video back means placing its sound for the first time. */
  owesClip(video: VideoRow): boolean {
    return video.removed_clips !== null && (JSON.parse(video.removed_clips) as TakenOff).owed === true;
  }

  /** Record the sound a video's audio became. False when it already has one. */
  claimAudio(videoId: string, soundId: string): boolean {
    return (
      this.prep("UPDATE story_videos SET audio_sound_id=? WHERE id=? AND audio_sound_id IS NULL").run(soundId, videoId)
        .changes > 0
    );
  }

  /** Have a video's sound taken out of it again. */
  forgetAudio(videoId: string): void {
    this.prep("UPDATE story_videos SET audio_sound_id=NULL WHERE id=?").run(videoId);
  }

  /** A video whose sound track turned out to be empty. */
  clearAudio(videoId: string): void {
    this.prep("UPDATE story_videos SET has_audio=0 WHERE id=? AND audio_sound_id IS NULL").run(videoId);
  }

  /** Every file a story's videos use, attached or taken off. */
  filenames(storyId: string): string[] {
    return (this.prep("SELECT filename FROM story_videos WHERE story_id=?").all(storyId) as { filename: string }[]).map(
      (r) => r.filename,
    );
  }

  allFilenames(): Set<string> {
    return new Set(
      (this.prep("SELECT filename FROM story_videos").all() as { filename: string }[]).map((r) => r.filename),
    );
  }

  /** Forget videos taken off before `before`. */
  purge(before: string): number {
    return this.prep("DELETE FROM story_videos WHERE removed_at IS NOT NULL AND removed_at < ?").run(before).changes;
  }

  /* --------------------------------------------------------------- markers */

  markers(storyId: string): StoryMarker[] {
    return this.prep("SELECT id, story_id, at_s, name FROM story_markers WHERE story_id=? ORDER BY at_s, created_at").all(
      storyId,
    ) as StoryMarker[];
  }

  marker(storyId: string, markerId: string): StoryMarker | null {
    return (this.prep("SELECT id, story_id, at_s, name FROM story_markers WHERE id=? AND story_id=?").get(
      markerId,
      storyId,
    ) ?? null) as StoryMarker | null;
  }

  addMarkers(storyId: string, markers: { id: string; at_s: number; name: string }[]): void {
    this.conn.transaction(() => {
      for (const m of markers) {
        this.prep("INSERT INTO story_markers (id, story_id, at_s, name, created_at) VALUES (?,?,?,?,?)").run(
          m.id, storyId, m.at_s, m.name, this.now(),
        );
      }
      this.touch(storyId);
    })();
  }

  updateMarker(storyId: string, markerId: string, patch: { at_s?: number; name?: string }): StoryMarker | null {
    const marker = this.marker(storyId, markerId);
    if (marker === null) return null;
    this.prep("UPDATE story_markers SET at_s=?, name=? WHERE id=?").run(
      patch.at_s ?? marker.at_s,
      patch.name ?? marker.name,
      markerId,
    );
    this.touch(storyId);
    return this.marker(storyId, markerId);
  }

  /** How many of them were there to remove. */
  removeMarkers(storyId: string, markerIds: string[]): number {
    return this.conn.transaction(() => {
      let gone = 0;
      for (const id of markerIds) {
        gone += this.prep("DELETE FROM story_markers WHERE id=? AND story_id=?").run(id, storyId).changes;
      }
      if (gone > 0) this.touch(storyId);
      return gone;
    })();
  }

  private touch(storyId: string): void {
    this.prep("UPDATE stories SET updated_at=? WHERE id=?").run(this.now(), storyId);
  }
}
