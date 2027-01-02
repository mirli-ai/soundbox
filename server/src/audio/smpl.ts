/**
 * Loop points inside a WAV file: the RIFF `smpl` (sampler) chunk, which game
 * engines and samplers read on import.
 *
 * Layout, from Microsoft's "New Multimedia Data Types and Data Techniques"
 * (https://www.mmsp.ece.mcgill.ca/Documents/AudioFormats/WAVE/Docs/RIFFNEW.pdf),
 * every field a little-endian uint32:
 *
 *     manufacturer, product        0: none
 *     sample period                nanoseconds per sample
 *     MIDI unity note, fraction    60: middle C, the default
 *     SMPTE format, SMPTE offset   0
 *     number of loops              1
 *     sampler data size            0
 *     then per loop: id, type (0 = forward), start, end, fraction,
 *     play count (0 = for ever)
 *
 * `start` and `end` count sample frames, and **`end` is inclusive**: the spec
 * says that sample is also played. The rest of Mirli uses an exclusive end, so
 * the last frame is written as `end - 1`.
 *
 * Godot 4 reads the same offsets when an import's loop mode is "Detect From
 * WAV", its default: `AudioStreamWAV::load_from_buffer` skips ten words, then
 * takes the type, `loop_begin` and `loop_end`, wherever the chunk sits
 * (https://github.com/godotengine/godot/blob/4.5-stable/scene/resources/audio_stream_wav.cpp).
 *
 * The chunk goes after `data`, so setting or clearing it never moves the audio
 * and never rewrites it, however long the file is.
 */

import { closeSync, fstatSync, ftruncateSync, openSync, readSync, writeSync } from "node:fs";

/** A loop in sample frames. `end` is exclusive. */
export interface LoopFrames {
  start: number;
  end: number;
}

const SMPL_BYTES = 36 + 24;

export function encodeSmpl(loop: LoopFrames, sampleRate: number): Buffer {
  const b = Buffer.alloc(8 + SMPL_BYTES);
  b.write("smpl", 0, "latin1");
  b.writeUInt32LE(SMPL_BYTES, 4);
  b.writeUInt32LE(Math.round(1e9 / sampleRate), 8 + 8);
  b.writeUInt32LE(60, 8 + 12);
  b.writeUInt32LE(1, 8 + 28);
  b.writeUInt32LE(loop.start, 8 + 36 + 8);
  b.writeUInt32LE(loop.end - 1, 8 + 36 + 12);
  return b;
}

interface Chunk {
  id: string;
  /** Offset of the chunk's 8-byte header. */
  at: number;
  size: number;
}

function readChunks(fd: number, length: number): Chunk[] {
  const head = Buffer.alloc(12);
  readSync(fd, head, 0, 12, 0);
  if (head.toString("latin1", 0, 4) !== "RIFF" || head.toString("latin1", 8, 12) !== "WAVE") {
    throw new Error("Not a RIFF/WAVE file");
  }
  const chunks: Chunk[] = [];
  let at = 12;
  while (at + 8 <= length) {
    readSync(fd, head, 0, 8, at);
    const size = head.readUInt32LE(4);
    chunks.push({ id: head.toString("latin1", 0, 4), at, size });
    at += 8 + size + (size & 1); // chunks are padded to an even length
  }
  return chunks;
}

/**
 * Set a WAV file's loop, or clear it with `null`. In place: only the end of
 * the file and the RIFF size are written. Returns the new file size.
 */
export function setWavLoop(path: string, loop: LoopFrames | null, sampleRate: number): number {
  const fd = openSync(path, "r+");
  try {
    let length = fstatSync(fd).size;
    const chunks = readChunks(fd, length);
    let changed = false;
    for (const chunk of chunks.filter((c) => c.id === "smpl").reverse()) {
      changed = true;
      if (chunk === chunks.at(-1)) {
        // Back to the end of the audio itself: the pad byte that went in to
        // keep this chunk on an even offset goes too.
        const before = chunks.at(-2)!;
        length = before.at + 8 + before.size;
        ftruncateSync(fd, length);
      } else {
        // Written by something else, ahead of other chunks. RIFF's own filler
        // id drops it without moving what follows.
        writeSync(fd, Buffer.from("JUNK", "latin1"), 0, 4, chunk.at);
      }
    }
    if (loop) {
      changed = true;
      // 24-bit mono with an odd number of frames ends on an odd byte, and the
      // next chunk has to start on an even one.
      const chunk = Buffer.concat([Buffer.alloc(length & 1), encodeSmpl(loop, sampleRate)]);
      writeSync(fd, chunk, 0, chunk.length, length);
      length += chunk.length;
    }
    if (changed) {
      const size = Buffer.alloc(4);
      size.writeUInt32LE(length - 8);
      writeSync(fd, size, 0, 4, 4);
    }
    return length;
  } finally {
    closeSync(fd);
  }
}

/** How many sample frames a WAV file holds, from its headers alone. */
export function wavFrames(path: string): number {
  const fd = openSync(path, "r");
  try {
    const chunks = readChunks(fd, fstatSync(fd).size);
    const fmt = chunks.find((c) => c.id === "fmt ");
    const data = chunks.find((c) => c.id === "data");
    if (!fmt || !data) return 0;
    const align = Buffer.alloc(2);
    readSync(fd, align, 0, 2, fmt.at + 8 + 12); // nBlockAlign: bytes per frame
    return Math.floor(data.size / Math.max(1, align.readUInt16LE(0)));
  } finally {
    closeSync(fd);
  }
}

/** Read a WAV file's first loop, or null. */
export function readWavLoop(path: string): LoopFrames | null {
  const fd = openSync(path, "r");
  try {
    const smpl = readChunks(fd, fstatSync(fd).size).find((c) => c.id === "smpl");
    if (!smpl || smpl.size < SMPL_BYTES) return null;
    const b = Buffer.alloc(SMPL_BYTES);
    readSync(fd, b, 0, SMPL_BYTES, smpl.at + 8);
    if (b.readUInt32LE(28) === 0) return null;
    return { start: b.readUInt32LE(36 + 8), end: b.readUInt32LE(36 + 12) + 1 };
  } finally {
    closeSync(fd);
  }
}
