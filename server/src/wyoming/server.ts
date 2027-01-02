/**
 * A Wyoming server, so Home Assistant can use this Mirli for speech.
 *
 * Wyoming has no authentication and no encryption: its own SECURITY.md says
 * that whatever can reach the port can use it. So it is off until someone
 * turns it on, listens on this machine only until they open it, and even then
 * answers private addresses only. The access token (auth.ts) cannot protect
 * it, because the protocol has nowhere to send one.
 *
 * What a connection can reach is small on purpose: the list of voices, speech
 * from text, and text from speech. Nothing is kept in the library.
 */

import { createServer, isIPv4, BlockList, type Server, type Socket } from "node:net";
import { networkInterfaces } from "node:os";

import { getLogger } from "../logging.js";
import type { MirliService } from "../service.js";
import { WyomingConnection, WyomingLoad } from "./connection.js";

const log = getLogger("mirli.wyoming");

const LOOPBACK = "127.0.0.1";
export const MAX_CONNECTIONS = 16;
/** From one address, so one device cannot keep the others out. */
export const MAX_PER_ADDRESS = 8;

/** Loopback, the private ranges (RFC 1918), link-local, and the shared range
 *  that VPNs such as Tailscale hand out (RFC 6598). */
const PRIVATE = new BlockList();
for (const [net, prefix] of [
  ["127.0.0.0", 8],
  ["10.0.0.0", 8],
  ["172.16.0.0", 12],
  ["192.168.0.0", 16],
  ["169.254.0.0", 16],
  ["100.64.0.0", 10],
] as const) {
  PRIVATE.addSubnet(net, prefix, "ipv4");
}

export function isPrivatePeer(address: string | undefined): boolean {
  const ip = (address ?? "").replace(/^::ffff:/i, "");
  return isIPv4(ip) && PRIVATE.check(ip, "ipv4");
}

export interface WyomingStatus {
  enabled: boolean;
  listening: boolean;
  /** `host:port` values to type into Home Assistant. */
  addresses: string[];
  error: string | null;
}

export class WyomingServer {
  private server: Server | null = null;
  private bound: { host: string; port: number } | null = null;
  private error: string | null = null;
  private readonly connections = new Map<WyomingConnection, string>();
  private readonly load = new WyomingLoad();
  /** One change at a time, so two quick settings changes cannot interleave. */
  private pending: Promise<void> = Promise.resolve();
  private closed = false;
  /** The port Mirli itself is on, once it is listening. */
  ownPort: number | null = null;

  constructor(private readonly svc: MirliService) {}

  /** When speech or a transcript was last asked for, in ms since 1970. */
  get usedAt(): number {
    return this.load.usedAt;
  }

  private get enabled(): boolean {
    return this.svc.config.settings.wyoming_enabled && this.svc.capabilities.wyoming;
  }

  /** Start, stop or move to match the settings. Never throws: a port that
   *  cannot be opened is reported by `status`. */
  sync(): Promise<void> {
    this.pending = this.pending.then(() => this.apply());
    return this.pending;
  }

  status(): WyomingStatus {
    return {
      enabled: this.enabled,
      listening: this.server !== null,
      addresses: this.server && this.bound ? this.addresses(this.bound) : [],
      error: this.error,
    };
  }

  async close(): Promise<void> {
    this.closed = true;
    await this.sync();
  }

  private addresses({ host, port }: { host: string; port: number }): string[] {
    if (host === LOOPBACK) return [`${LOOPBACK}:${port}`];
    const found = Object.values(networkInterfaces())
      .flatMap((list) => list ?? [])
      .filter((a) => a.family === "IPv4" && !a.internal && isPrivatePeer(a.address) && !a.address.startsWith("169.254."))
      .map((a) => `${a.address}:${port}`);
    return found.length ? found : [`${LOOPBACK}:${port}`];
  }

  private async apply(): Promise<void> {
    const { wyoming_lan: lan, wyoming_port: port } = this.svc.config.settings;
    const wanted = this.enabled && !this.closed ? { host: lan ? "0.0.0.0" : LOOPBACK, port } : null;
    if (this.server && wanted && this.bound?.host === wanted.host && this.bound.port === wanted.port) return;
    await this.stop();
    this.error = null;
    if (!wanted) return;
    // On another address the system can allow both, and Mirli would lose the
    // port the next time it starts.
    if (wanted.port === this.ownPort) {
      this.error = `Port ${port} is the one Mirli uses. Choose another.`;
      log.warning(`Wyoming did not start. ${this.error}`);
      return;
    }
    try {
      this.server = await this.listen(wanted.host, wanted.port);
      const address = this.server.address();
      this.bound = { host: wanted.host, port: address && typeof address === "object" ? address.port : wanted.port };
      log.info(`Wyoming listening on ${wanted.host}:${this.bound.port}`);
      if (lan) log.warning("Wyoming is open to other devices, and the protocol has no password.");
    } catch (exc) {
      const code = (exc as NodeJS.ErrnoException).code;
      this.error =
        code === "EADDRINUSE"
          ? `Port ${port} is in use by another program.`
          : `Port ${port} could not be opened: ${exc instanceof Error ? exc.message : String(exc)}`;
      log.warning(`Wyoming did not start. ${this.error}`);
    }
  }

  private listen(host: string, port: number): Promise<Server> {
    return new Promise((resolve, reject) => {
      const server = createServer((socket) => this.accept(socket));
      server.once("error", reject);
      // Without `exclusive`, a cluster worker could share the port.
      server.listen({ host, port, exclusive: true }, () => {
        server.off("error", reject);
        server.on("error", (exc) => log.warning(`Wyoming: ${exc.message}`));
        resolve(server);
      });
    });
  }

  private accept(socket: Socket): void {
    // An error with no listener would take the process down.
    socket.on("error", () => {});
    if (!isPrivatePeer(socket.remoteAddress)) {
      log.warning(`Wyoming refused a connection from ${socket.remoteAddress ?? "an unknown address"}.`);
      socket.destroy();
      return;
    }
    const address = socket.remoteAddress ?? "";
    let same = 0;
    for (const other of this.connections.values()) if (other === address) same++;
    if (this.connections.size >= MAX_CONNECTIONS || same >= MAX_PER_ADDRESS) {
      log.warning(`Wyoming refused a connection from ${address}: too many are open.`);
      socket.destroy();
      return;
    }
    const connection = new WyomingConnection(this.svc, socket, this.load, () => this.connections.delete(connection));
    this.connections.set(connection, address);
  }

  private async stop(): Promise<void> {
    const server = this.server;
    this.server = null;
    this.bound = null;
    if (!server) return;
    const done = new Promise<void>((resolve) => server.close(() => resolve()));
    for (const connection of [...this.connections.keys()]) connection.destroy();
    await done;
    log.info("Wyoming stopped");
  }
}
