/**
 * `fetch` for a model server on this machine, with no limit of its own on how
 * long an answer takes.
 *
 * Node's `fetch` gives up when the response headers take over five minutes,
 * and audio.cpp sends them only once the audio is ready. On a slow computer
 * that failed every render over five minutes, with "fetch failed".
 */

import { request } from "node:http";
import { Readable } from "node:stream";

export interface LocalRequest {
  method?: string;
  headers?: Record<string, string>;
  body?: string;
  signal?: AbortSignal;
  /** Give up once nothing has arrived for this long. */
  quietMs?: number;
}

export async function localFetch(url: string, init: LocalRequest = {}): Promise<Response> {
  return await new Promise((resolve, reject) => {
    const body = init.body === undefined ? null : Buffer.from(init.body, "utf-8");
    const req = request(
      url,
      {
        method: init.method ?? "GET",
        headers: { ...init.headers, ...(body && { "content-length": String(body.length) }) },
        signal: init.signal,
        // A connection of its own: a kept one may belong to a server process
        // that has been replaced since.
        agent: false,
      },
      (res) => {
        const headers = new Headers();
        for (const [name, value] of Object.entries(res.headers)) {
          if (value !== undefined) headers.set(name, Array.isArray(value) ? value.join(", ") : value);
        }
        const status = res.statusCode ?? 500;
        const empty = status === 204 || status === 304;
        if (empty) res.resume();
        resolve(new Response(empty ? null : (Readable.toWeb(res) as ReadableStream<Uint8Array>), { status, headers }));
      },
    );
    req.on("error", reject);
    if (init.quietMs) {
      req.setTimeout(init.quietMs, () =>
        req.destroy(new Error(`The model server sent nothing for ${Math.round(init.quietMs! / 1000)}s.`)),
      );
    }
    req.end(body ?? undefined);
  });
}
