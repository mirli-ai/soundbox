/**
 * WebSockets on the HTTP server.
 *
 * `@fastify/websocket` sends the handshake through Fastify's router, so the
 * Host check, the access token (auth.ts) and the capability guards all run
 * before a socket opens, as they do for any request. Two things HTTP gets from
 * the browser do not exist here: a WebSocket has no CORS, so any web page can
 * open one to localhost and read the answers. `refuseForeignPage` stops that.
 */

import type { IncomingMessage } from "node:http";

import fastifyWebsocket from "@fastify/websocket";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

import { getLogger } from "../logging.js";
import { isAllowedOrigin } from "../routes/helpers.js";
import { sessions } from "./session.js";

const log = getLogger("mirli.sockets");

/** The largest message a client may send. Text only, so this is generous. */
export const MAX_MESSAGE_BYTES = 64 * 1024;
/** How long a client has to answer the close handshake at shutdown. */
const CLOSE_GRACE_MS = 1_000;

const SOCKET_PATHS = [/^\/api\/speak\/socket$/, /^\/elevenlabs\/v1\/text-to-speech\/[^/]+\/stream-input$/];

function isSocketPath(url: string | undefined): boolean {
  const path = (url ?? "").split("?")[0]!;
  return SOCKET_PATHS.some((p) => p.test(path));
}

/**
 * For `http.createServer`. Anything else that asks to upgrade keeps getting an
 * ordinary answer, as it did before there were sockets: Java's HttpClient
 * offers `Upgrade: h2c` on every plain HTTP request. Node before 22.21 ignores
 * this, and the `preParsing` hook below refuses them instead.
 */
export function shouldUpgrade(request: IncomingMessage): boolean {
  return request.headers.upgrade?.toLowerCase() === "websocket" && isSocketPath(request.url);
}

/** Throws nothing and returns the refusal, or null to go ahead. */
export function refuseForeignPage(request: FastifyRequest): string | null {
  const { origin } = request.headers;
  if (
    (origin !== undefined && !isAllowedOrigin(origin, request.headers.host)) ||
    request.headers["sec-fetch-site"] === "cross-site"
  ) {
    return "This request came from a web page on another site, which this server does not accept.";
  }
  return null;
}

/** What a socket route answers to a request that is not a handshake. */
export function upgradeRequired(_request: FastifyRequest, reply: FastifyReply): FastifyReply {
  return reply
    .code(426)
    .header("Upgrade", "websocket")
    .send({ detail: "This endpoint is a WebSocket. Connect with ws:// or wss://." });
}

export function registerSockets(app: FastifyInstance): void {
  void app.register(fastifyWebsocket, {
    options: { maxPayload: MAX_MESSAGE_BYTES, perMessageDeflate: false },
    // `ws` has already sent the right close code (1009 for a message that is
    // too big), so the socket is left to finish closing.
    errorHandler: (error) => log.debug(`socket error: ${error.message}`),
    preClose(this: FastifyInstance, done: () => void) {
      for (const session of sessions) session.close(1001, "The server is stopping.");
      const { websocketServer } = this;
      setTimeout(() => websocketServer.clients.forEach((client) => client.terminate()), CLOSE_GRACE_MS);
      websocketServer.close();
      done();
    },
  });

  // A refused handshake has left Node's HTTP server, so nothing else closes its
  // connection. The plugin does it only for a refusal that comes after its own
  // hook, and the Host and access token checks come before. A socket that did
  // open never sends headers this way. Node's own event says which requests
  // these are: before 22.21 it is all that ask for any upgrade.
  const upgrades = new WeakSet<IncomingMessage>();
  app.server.prependListener("upgrade", (request) => upgrades.add(request));
  app.addHook("onResponse", async (request, reply) => {
    if (upgrades.has(request.raw) && reply.raw.headersSent) request.raw.socket.destroySoon();
  });

  app.addHook("preParsing", async (request, reply) => {
    if (request.ws && !isSocketPath(request.url)) {
      return reply.code(400).send({ detail: "This endpoint does not take protocol upgrades." });
    }
  });
}
