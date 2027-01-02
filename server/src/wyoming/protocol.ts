/**
 * The Wyoming wire format: a JSON header line, then optionally a block of JSON
 * data and a block of raw bytes, whose lengths (in bytes) the header gives.
 *
 *   {"type":"audio-chunk","data_length":41,"payload_length":640}\n
 *   {"rate":16000,"width":2,"channels":1}<640 bytes of PCM>
 *
 * Source: https://github.com/OHF-Voice/wyoming, README.md and wyoming/event.py
 * (MIT), read at commit 25b6a628. That library puts no cap on the two lengths.
 * This one does, because anything that can reach the port can send them.
 */

export interface WyomingEvent {
  type: string;
  data: Record<string, unknown>;
  payload: Buffer;
}

export class ProtocolError extends Error {}

/** asyncio's default line limit, which is what the Python library accepts. */
const MAX_HEADER_BYTES = 64 * 1024;
const MAX_DATA_BYTES = 256 * 1024;
const MAX_PAYLOAD_BYTES = 1024 * 1024;

const EMPTY = Buffer.alloc(0);

export function encodeEvent(type: string, data: Record<string, unknown> | null = null, payload: Buffer = EMPTY): Buffer {
  const block = data && Object.keys(data).length ? Buffer.from(JSON.stringify(data), "utf8") : EMPTY;
  const header: Record<string, unknown> = { type };
  if (block.length) header["data_length"] = block.length;
  if (payload.length) header["payload_length"] = payload.length;
  return Buffer.concat([Buffer.from(`${JSON.stringify(header)}\n`, "utf8"), block, payload]);
}

function parseObject(bytes: Buffer, what: string): Record<string, unknown> {
  let value: unknown;
  try {
    value = JSON.parse(bytes.toString("utf8"));
  } catch {
    throw new ProtocolError(`The ${what} is not JSON.`);
  }
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new ProtocolError(`The ${what} is not a JSON object.`);
  }
  return value as Record<string, unknown>;
}

function blockLength(header: Record<string, unknown>, name: string, max: number): number {
  const value = header[name];
  if (value === undefined || value === null) return 0;
  if (typeof value !== "number" || !Number.isInteger(value)) throw new ProtocolError(`${name} is not a whole number.`);
  if (value > max) throw new ProtocolError(`${name} is over the limit of ${max} bytes.`);
  return Math.max(0, value);
}

/** Bytes joined as they arrive, in one buffer that doubles. Keeping the pieces
 *  instead costs a hundred bytes or more for each, whatever its size, and a
 *  peer chooses the size. */
export class Bytes {
  private buf = Buffer.allocUnsafe(1024);
  length = 0;

  append(chunk: Buffer): void {
    const wanted = this.length + chunk.length;
    if (wanted > this.buf.length) {
      const grown = Buffer.allocUnsafe(Math.max(wanted, this.buf.length * 2));
      this.buf.copy(grown, 0, 0, this.length);
      this.buf = grown;
    }
    chunk.copy(this.buf, this.length);
    this.length = wanted;
  }

  /** What is held. Valid until the next call to `append` or `drop`. */
  view(): Buffer {
    return this.buf.subarray(0, this.length);
  }

  /** Forget the first `count` bytes. */
  drop(count: number): void {
    const rest = this.buf.subarray(count, this.length);
    if (rest.length * 4 < this.buf.length) this.buf = Buffer.concat([rest], Math.max(rest.length, 1024));
    else this.buf.copyWithin(0, count, this.length);
    this.length = rest.length;
  }
}

/**
 * Turns a byte stream into events. `push` throws `ProtocolError` on anything
 * that is not Wyoming; the connection is then no use and must be closed. That
 * is also what keeps a web page out: a browser can post to a local port, but
 * its request starts with an HTTP line, which is not a header.
 */
export class EventReader {
  private readonly held = new Bytes();
  /** How far the header line being read has been searched for its end. */
  private searched = 0;
  private header: { type: string; inline: Record<string, unknown>; data: number; payload: number } | null = null;

  push(chunk: Buffer): WyomingEvent[] {
    const events: WyomingEvent[] = [];
    this.held.append(chunk);
    const buf = this.held.view();
    let at = 0;
    for (;;) {
      if (!this.header) {
        const newline = buf.indexOf(0x0a, at + this.searched);
        if ((newline === -1 ? buf.length : newline) - at > MAX_HEADER_BYTES) {
          throw new ProtocolError("The header line is too long.");
        }
        if (newline === -1) {
          this.searched = buf.length - at;
          break;
        }
        this.searched = 0;
        const header = parseObject(buf.subarray(at, newline), "header");
        const { type, data } = header;
        if (typeof type !== "string" || !type) throw new ProtocolError("The header has no type.");
        this.header = {
          type,
          inline: data !== null && typeof data === "object" && !Array.isArray(data) ? (data as Record<string, unknown>) : {},
          data: blockLength(header, "data_length", MAX_DATA_BYTES),
          payload: blockLength(header, "payload_length", MAX_PAYLOAD_BYTES),
        };
        at = newline + 1;
      }
      const { type, inline, data, payload } = this.header;
      const end = at + data + payload;
      if (buf.length < end) break;
      events.push({
        type,
        data: data ? { ...inline, ...parseObject(buf.subarray(at, at + data), "data") } : inline,
        payload: Buffer.from(buf.subarray(at + data, end)),
      });
      at = end;
      this.header = null;
    }
    if (at) this.held.drop(at);
    return events;
  }
}
