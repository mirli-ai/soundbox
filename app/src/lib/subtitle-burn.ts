/**
 * Subtitles as part of the picture: laying a cue out, drawing it on a canvas,
 * and writing a video again with its cues drawn in. The player's overlay draws
 * with the same function, so what it shows is what gets burned in. Mediabunny
 * loads only for the burning, because the player's page imports this too.
 */

import type { Input, InputVideoTrack, Output, VideoCodec, VideoSample, VideoSampleSink } from "mediabunny";

import type { SubtitleCue, SubtitleStyle } from "@/lib/dub-api";

type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** What drawing needs to know about a language. */
export interface SubtitleLanguage {
  code: string;
  rtl?: true;
}

/* ---------------------------------------------------------------- sizes */

/**
 * A row's height as a share of the picture's shorter side. The BBC asks for
 * 7-8% of the height in 16:9, 4:3 and square, and 3.9-4.5% in 9:16: 7% of the
 * shorter side is inside both. Small and large are our own steps from there.
 * https://www.bbc.co.uk/accessibility/forproducts/guides/subtitles/, as quoted in
 * https://lingualconsultancy.com/knowledge/subtitle-safe-areas-and-font-size-across-video-formats/
 */
const ROW = { small: 0.055, medium: 0.07, large: 0.085 } as const;
/** Above and below the baseline, in ems: a row 1.2 ems high. Our choice. */
const ABOVE = 0.9;
const BELOW = 0.3;
/**
 * Kept clear at every edge: the 5% of EBU R 95's graphics safe area
 * (https://tech.ebu.ch/docs/r/r095.pdf), which leaves SMPTE ST 2046-1's 90%.
 */
const SAFE = 0.05;
/** At the top and bottom of a tall picture, where phone apps put buttons: the
 *  BBC's central 75%, again second-hand (https://convertaudiototext.com/blog/subtitle-styling-best-practices). */
const SAFE_TALL = 0.125;
/** Netflix's limit (Timed Text Style Guide, General Requirements, 4). */
const MOST_ROWS = 2;
/** A tall picture has the room, and a third row beats tiny text. Our choice. */
const MOST_ROWS_TALL = 3;
/** Shrink this far before moving the line breaks, which were put where the sense breaks. Our choice. */
const SHRINK_FIRST = 0.9;
/** Ours too, in ems: the outline's width and the box's space beside the text. */
const OUTLINE = 0.07;
const PADDING = 0.3;
/** How solid the box is. White on it stays over 10:1 on a white picture; WCAG AAA asks for 7:1. */
const BOX_ALPHA = 0.75;

/* --------------------------------------------------------------- layout */

/** Of text one pixel high: how wide it is and how far its ink goes up and down. */
export interface Extent {
  width: number;
  ascent: number;
  descent: number;
}

export interface CueLayout {
  /** Font size in pixels. */
  size: number;
  /** `y` is the baseline, `x` the middle. */
  rows: { text: string; x: number; y: number; width: number; top: number; bottom: number }[];
}

const UNSPACED = new Set(["zh", "yue", "ja", "th", "lo", "km", "my"]);
/** What can't begin or end a row; the same rules as server/src/captions.ts, shortened. */
const NO_START = /^(?:[\s\u200b\p{M}\p{Pe}\p{Pf}.,!?:;%…·・~～\-–—、。，．！？：；ー々ゝゞヽヾぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶๆฯໆຯ។៕៖ៗ၊။]|[က-အ][\u1039\u103a])/u;
const NO_END = /(?:[\p{Ps}\p{Pi}เ-ไເ-ໄ]|\u1039|\u17d2)$/u;

/** The pieces a row may break between. */
function pieces(rows: string[], code: string): string[] {
  if (!UNSPACED.has(code)) return rows.join(" ").match(/\S+\s*/g) ?? [];
  const text = rows.reduce((a, b) => (/[\p{Script=Latin}\d]$/u.test(a) && /^[\p{Script=Latin}\d]/u.test(b) ? `${a} ${b}` : a + b));
  const out: string[] = [];
  for (const { segment } of new Intl.Segmenter(code, { granularity: "word" }).segment(text)) {
    if (out.length && (NO_START.test(segment) || NO_END.test(out.at(-1)!.trimEnd()))) out[out.length - 1] += segment;
    else out.push(segment);
  }
  return out;
}

/** The pieces in `count` rows, the longest as short as it can be. */
function wrap(list: string[], count: number, widthOf: (text: string) => number): string[] {
  const whole = list.map(widthOf);
  const trimmed = list.map((p) => widthOf(p.trimEnd()));
  const best = (from: number, left: number): { longest: number; cuts: number[] } => {
    let width = 0;
    let found = { longest: Infinity, cuts: [] as number[] };
    for (let i = from; i < list.length; i++) {
      const row = width + trimmed[i]!;
      width += whole[i]!;
      if (row >= found.longest) break;
      if (i === list.length - 1) return { longest: row, cuts: [] };
      if (left === 1) continue;
      const rest = best(i + 1, left - 1);
      const longest = Math.max(row, rest.longest);
      if (longest < found.longest) found = { longest, cuts: [i + 1, ...rest.cuts] };
    }
    return found;
  };
  const cuts = [0, ...best(0, count).cuts, list.length];
  return cuts.slice(1).map((to, i) => list.slice(cuts[i], to).join("").trim());
}

/** Where a cue's rows go in a picture. Never outside it: rows too long are broken again, then made smaller. */
export function layoutCue(
  width: number,
  height: number,
  text: string,
  style: SubtitleStyle,
  language: SubtitleLanguage,
  measure: (text: string) => Extent,
): CueLayout | null {
  const given = text.split("\n").map((r) => r.trim()).filter(Boolean);
  if (!given.length) return null;
  const tall = height > width;
  const edge = height * (tall ? SAFE_TALL : SAFE);
  const full = (Math.min(width, height) * ROW[style.size]) / (ABOVE + BELOW);
  const padding = style.background === "box" ? PADDING : style.background === "outline" ? OUTLINE : 0;

  const fit = (rows: string[]) => {
    const extents = rows.map(measure);
    // Khmer, Burmese and Thai stack marks past a normal row: make room, so rows never touch.
    const up = extents.map((e) => Math.max(ABOVE, e.ascent + OUTLINE));
    const down = extents.map((e) => Math.max(BELOW, e.descent + OUTLINE));
    const wide = Math.max(...extents.map((e) => e.width)) + 2 * padding;
    const high = up.reduce((a, b) => a + b, 0) + down.reduce((a, b) => a + b, 0);
    const size = Math.min(full, (width * (1 - 2 * SAFE)) / wide, (height - 2 * edge) / high);
    return { rows, extents, up, down, high, size };
  };

  let best = fit(given);
  // Rows that start with dashes are two people talking: they stay apart.
  const talk = given.length > 1 && given.every((r) => /^[\u200e\u200f]?[-–—]/.test(r));
  if (best.size < full * SHRINK_FIRST && !talk) {
    const list = pieces(given, language.code);
    const most = Math.max(given.length, tall ? MOST_ROWS_TALL : MOST_ROWS);
    for (let count = given.length; count <= most && best.size < full * SHRINK_FIRST; count++) {
      const next = fit(wrap(list, count, (t) => measure(t).width));
      if (next.size > best.size) best = next;
    }
  }

  const { size } = best;
  let y = style.position === "top" ? edge : height - edge - best.high * size;
  return {
    size,
    rows: best.rows.map((row, i) => {
      const top = y;
      y += (best.up[i]! + best.down[i]!) * size;
      return { text: row, x: width / 2, y: top + best.up[i]! * size, width: best.extents[i]!.width * size, top, bottom: y };
    }),
  };
}

/** The cue on screen at a time. Of two at once, the one that began last. */
export const cueAt = (cues: readonly SubtitleCue[], s: number): SubtitleCue | null =>
  cues.findLast((c) => c.start_s <= s && s < c.end_s) ?? null;

/* -------------------------------------------------------------- drawing */

/**
 * Fonts that come with Windows, macOS and most Linux desktops, by language. A
 * generic name alone can give Japanese its Chinese shapes.
 */
const SCRIPT_FONTS: Record<string, { sans: string[]; serif?: string[]; mono?: string[] }> = {
  ja: {
    sans: ["Yu Gothic UI", "Yu Gothic", "Meiryo", "Hiragino Sans", "Noto Sans CJK JP", "Noto Sans JP"],
    serif: ["Yu Mincho", "MS PMincho", "Hiragino Mincho ProN", "Noto Serif CJK JP"],
    mono: ["MS Gothic", "Osaka-Mono", "Noto Sans Mono CJK JP"],
  },
  zh: {
    sans: ["Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", "Noto Sans SC"],
    serif: ["SimSun", "Songti SC", "Noto Serif CJK SC"],
    mono: ["NSimSun", "Noto Sans Mono CJK SC"],
  },
  yue: {
    sans: ["Microsoft JhengHei", "PingFang HK", "Noto Sans CJK HK", "Noto Sans CJK TC"],
    serif: ["PMingLiU", "Songti TC", "Noto Serif CJK TC"],
    mono: ["MingLiU", "Noto Sans Mono CJK HK"],
  },
  ko: {
    sans: ["Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans CJK KR", "Noto Sans KR"],
    serif: ["Batang", "AppleMyungjo", "Noto Serif CJK KR"],
    mono: ["GulimChe", "Noto Sans Mono CJK KR"],
  },
  hi: { sans: ["Nirmala UI", "Kohinoor Devanagari", "Noto Sans Devanagari"], serif: ["Noto Serif Devanagari"] },
  th: { sans: ["Leelawadee UI", "Thonburi", "Noto Sans Thai"], serif: ["Noto Serif Thai"] },
  lo: { sans: ["Leelawadee UI", "Lao Sangam MN", "Noto Sans Lao"], serif: ["Noto Serif Lao"] },
  km: { sans: ["Leelawadee UI", "Khmer Sangam MN", "Noto Sans Khmer"], serif: ["Noto Serif Khmer"] },
  my: { sans: ["Myanmar Text", "Myanmar Sangam MN", "Noto Sans Myanmar"], serif: ["Noto Serif Myanmar"] },
  ar: { sans: ["Segoe UI", "Geeza Pro", "Noto Sans Arabic"], serif: ["Times New Roman", "Noto Naskh Arabic"] },
  he: { sans: ["Segoe UI", "Arial Hebrew", "Noto Sans Hebrew"], serif: ["Times New Roman", "Noto Serif Hebrew"] },
};
const LATIN_FONTS = {
  sans: ["Arial", "Helvetica Neue", "Liberation Sans"],
  serif: ["Times New Roman", "Liberation Serif"],
  mono: ["Consolas", "Menlo", "DejaVu Sans Mono"],
};
const GENERIC = { sans: "sans-serif", serif: "serif", mono: "monospace" };

function fontFamily(font: SubtitleStyle["font"], code: string): string {
  const own = SCRIPT_FONTS[code];
  const names = [...(own?.[font] ?? []), ...LATIN_FONTS[font], ...(own?.sans ?? [])];
  return [...new Set(names)].map((n) => `"${n}"`).join(", ") + `, ${GENERIC[font]}`;
}

/** Black or white, whichever stands out more from a colour (WCAG 2's contrast). */
export function contrasting(color: string): "#000000" | "#ffffff" {
  const [r = 1, g = 1, b = 1] = (/^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(color)?.slice(1) ?? []).map((hex) => {
    const c = parseInt(hex, 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return (luminance + 0.05) / 0.05 >= 1.05 / (luminance + 0.05) ? "#000000" : "#ffffff";
}

function setFont(ctx: Context, size: number, style: SubtitleStyle, language: SubtitleLanguage) {
  // Not in every browser yet; the font list covers those without it.
  if ("lang" in ctx) ctx.lang = language.code;
  ctx.direction = language.rtl ? "rtl" : "ltr";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  // 500 is Yu Gothic Medium, whose regular is too thin over a picture; fonts without one use their regular.
  ctx.font = `500 ${size}px ${fontFamily(style.font, language.code)}`;
}

/** Draws a cue and says which rows of pixels it may have touched. */
function paint(
  ctx: Context,
  width: number,
  height: number,
  text: string,
  style: SubtitleStyle,
  language: SubtitleLanguage,
): { top: number; bottom: number } | null {
  ctx.save();
  try {
    const PROBE = 100;
    setFont(ctx, PROBE, style, language);
    const layout = layoutCue(width, height, text, style, language, (t) => {
      const m = ctx.measureText(t);
      // Centred, so ink past the advance on either side counts twice.
      const ink = 2 * Math.max(m.actualBoundingBoxLeft, m.actualBoundingBoxRight);
      return {
        width: Math.max(m.width, ink) / PROBE,
        ascent: m.actualBoundingBoxAscent / PROBE,
        descent: m.actualBoundingBoxDescent / PROBE,
      };
    });
    if (!layout) return null;
    const { size, rows } = layout;
    const behind = contrasting(style.color);
    setFont(ctx, size, style, language);
    if (style.background === "box") {
      // One path, so rows that meet aren't painted twice where they do.
      ctx.beginPath();
      for (const r of rows) {
        const left = Math.round(r.x - r.width / 2 - PADDING * size);
        const top = Math.round(r.top);
        ctx.rect(left, top, Math.round(r.x + r.width / 2 + PADDING * size) - left, Math.round(r.bottom) - top);
      }
      ctx.globalAlpha = BOX_ALPHA;
      ctx.fillStyle = behind;
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (style.background === "outline") {
      ctx.strokeStyle = behind;
      ctx.lineJoin = "round";
      ctx.lineWidth = 2 * OUTLINE * size;
      for (const r of rows) ctx.strokeText(r.text, r.x, r.y);
    }
    ctx.fillStyle = style.color;
    for (const r of rows) ctx.fillText(r.text, r.x, r.y);
    return { top: Math.max(0, Math.floor(rows[0]!.top) - 2), bottom: Math.min(height, Math.ceil(rows.at(-1)!.bottom) + 2) };
  } finally {
    ctx.restore();
  }
}

/** Draw one cue on a 2D canvas the size of the picture. The player's overlay and the export both use it. */
export function drawCue(
  ctx: Context,
  width: number,
  height: number,
  text: string,
  style: SubtitleStyle,
  language: SubtitleLanguage,
): void {
  paint(ctx, width, height, text, style, language);
}

/* -------------------------------------------------------------- burning */

/** A cue may come this late before the frame it falls in is shown twice. Two frames at 24 a second. */
const LATE_S = 2 / 24;

/**
 * When to write a frame that is on screen from `start` to `end`: once, and
 * again wherever a cue comes or goes inside it. Screen recordings hold one
 * frame for seconds, and a subtitle can't wait for the next.
 */
export function frameTimes(start: number, end: number, cues: readonly SubtitleCue[]): number[] {
  const out = [start];
  if (end - start <= LATE_S) return out;
  const changes = cues.flatMap((c) => [c.start_s, c.end_s]).filter((t) => t > start && t < end);
  for (const t of changes.sort((a, b) => a - b)) {
    if (t - out.at(-1)! > 0.001 && end - t > 0.001 && cueAt(cues, t) !== cueAt(cues, out.at(-1)!)) out.push(t);
  }
  return out;
}

/** What H.264 needs for the same picture, over the source's rate. Encoders differ; these are our own, on the generous side. */
const OVER_SOURCE: Partial<Record<VideoCodec, number>> = { avc: 1.25, hevc: 1.9, vp9: 1.8, av1: 2.2 };

/** Bits per second for the new picture, from the source's, within what its size and frame rate can use. */
export function burnBitrate(source: { codec: VideoCodec | null; bitrate: number; fps: number }, width: number, height: number): number {
  const pixels = width * height * Math.min(120, Math.max(1, source.fps || 30));
  const wanted = source.bitrate * ((source.codec && OVER_SOURCE[source.codec]) || 1.25);
  return Math.round(Math.min(0.25 * pixels, Math.max(0.03 * pixels, wanted)));
}

/** The track's frames, by whichever decoder gets through the first. Graphics cards say yes to odd sizes, then fail. */
async function readable(track: InputVideoTrack): Promise<VideoSampleSink | null> {
  const { VideoSampleSink } = await import("mediabunny");
  const first = await track.getFirstTimestamp();
  for (const hardwareAcceleration of ["no-preference", "prefer-software"] as const) {
    const sink = new VideoSampleSink(track, { hardwareAcceleration });
    try {
      const sample = await sink.getSample(first);
      sample?.close();
      if (sample) return sink;
    } catch {
      // The next one may manage.
    }
  }
  return null;
}

const even = (n: number) => Math.max(2, n - (n % 2));

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/**
 * Decode, draw and encode the picture into `output`, in place of copyPicture().
 * Same timing rules: times are kept from 0:00, so a picture that starts late
 * still does. Turned video is written upright. If `execute()` rejects, cancel
 * `output`.
 *
 * `hdr` is true when the source is HDR. A 2D canvas is 8-bit SDR, so the
 * browser maps its colours and the new file is SDR.
 */
export async function burnPicture(
  input: Input,
  output: Output,
  options: {
    cues: SubtitleCue[];
    style: SubtitleStyle;
    language: SubtitleLanguage;
    onProgress?: (fraction: number) => void;
    signal?: AbortSignal;
  },
): Promise<{ execute(): Promise<void>; hdr: boolean }> {
  const { cues, style, language, onProgress, signal } = options;
  const { getFirstEncodableVideoCodec, Quality, VideoSample, VideoSampleSource } = await import("mediabunny");
  signal?.throwIfAborted();
  const track = await input.getPrimaryVideoTrack();
  if (!track) throw new Error("This file has no picture.");
  const frames = (await track.canDecode()) && (await readable(track));
  if (!frames) throw new Error("This video's picture can't be read here.");

  const shown = { width: await track.getDisplayWidth(), height: await track.getDisplayHeight() };
  // Encoders want even sizes. An odd last line is dropped: scaling would blur all of it.
  const width = even(shown.width);
  const height = even(shown.height);
  const stats = await track.computePacketStats();
  const bitrate = burnBitrate(
    { codec: await track.getCodec(), bitrate: stats.averageBitrate, fps: stats.averagePacketRate },
    width,
    height,
  );
  const quality = new Quality({ bitrate, bitrateMode: "variable" });
  const writable = output.format.getSupportedVideoCodecs();
  const codec = await getFirstEncodableVideoCodec(
    (["avc", "hevc", "vp9", "av1"] as const).filter((c) => writable.includes(c)),
    { width, height, quality },
  );
  if (!codec) throw new Error(`A ${width} × ${height} picture can't be written here.`);
  const [duration, hdr, name, languageCode, disposition] = await Promise.all([
    track.computeDuration(),
    track.hasHighDynamicRange(),
    track.getName(),
    track.getLanguageCode(),
    track.getDisposition(),
  ]);
  signal?.throwIfAborted();

  const source = new VideoSampleSource({ codec, quality });
  output.addVideoTrack(source, {
    name: name ?? undefined,
    languageCode: /^[a-z]{3}$/.test(languageCode) ? languageCode : undefined,
    disposition,
  });

  const execute = async () => {
    const picture = new OffscreenCanvas(width, height);
    const ctx = picture.getContext("2d", { alpha: false })!;
    const overlay = new OffscreenCanvas(width, height);
    const text = overlay.getContext("2d")!;
    let drawn: SubtitleCue | null = null;
    let band: { top: number; bottom: number } | null = null;
    let at = 0;

    const write = async (sample: VideoSample, end: number) => {
      const start = Math.max(0, sample.timestamp);
      if (end <= start && sample.timestamp < 0) return;
      const times = frameTimes(start, end, cues);
      for (const [i, time] of times.entries()) {
        signal?.throwIfAborted();
        at = time;
        if (sample.displayWidth === shown.width && sample.displayHeight === shown.height) {
          sample.draw(ctx, 0, 0, shown.width, shown.height);
        } else {
          // The size changed part way through the file.
          ctx.fillRect(0, 0, width, height);
          sample.drawWithFit(ctx, { fit: "contain" });
        }
        const cue = cueAt(cues, time);
        if (cue !== drawn) {
          text.clearRect(0, 0, width, height);
          band = cue && paint(text, width, height, cue.text, style, language);
          drawn = cue;
        }
        if (band) {
          const high = band.bottom - band.top;
          ctx.drawImage(overlay, 0, band.top, width, high, 0, band.top, width, high);
        }
        const frame = new VideoSample(picture, { timestamp: time, duration: Math.max(0, (times[i + 1] ?? end) - time) });
        try {
          // Waits while the encoder or the file is behind, so frames never pile up.
          await source.add(frame);
        } finally {
          frame.close();
        }
      }
      if (duration > 0) onProgress?.(Math.min(1, end / duration));
    };

    // One frame behind, because only the next one's time says when this one ends.
    let held: VideoSample | null = null;
    try {
      for await (const sample of frames.samples(0)) {
        const before: VideoSample | null = held;
        held = sample;
        try {
          if (before) await write(before, sample.timestamp);
        } finally {
          before?.close();
        }
      }
      if (held) await write(held, held.timestamp + held.duration);
      source.close();
      onProgress?.(1);
    } catch (error) {
      signal?.throwIfAborted();
      throw new Error(`The picture could not be written past ${clock(at)}.`, { cause: error });
    } finally {
      held?.close();
    }
  };
  return { execute, hdr };
}
