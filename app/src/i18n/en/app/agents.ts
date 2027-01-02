import { area } from "../../messages";
import type { Plural } from "../../format";

/** The Agents page: which AI agents connected over MCP, and what they called. */
export const agentsText = area("agents", {
  title: "Agents",
  intro:
    "Mirli is built to be driven by AI agents over MCP, not just by this app. This page is the mission control for that: who has connected, what they have called, and how it went.",

  /** The four figures across the top. A call is one use of a tool by an agent. */
  stats: {
    calls: "Calls (24h)",
    callsHint: "{count} all-time",
    sounds: "Sounds via MCP",
    soundsHint: "in the library",
    active: "Active agents",
    activeHint: "{count} ever connected",
    errors: "Errors",
    /** {when} is a relative time, e.g. "5m ago". */
    errorsHint: "last call {when}",
  },

  tabs: {
    overview: "Overview",
    skills: "Skills",
  },

  connect: {
    title: "Connect an agent",
    http: "Streamable HTTP (preferred)",
    copyEndpoint: "Copy the MCP endpoint",
    copyClaude: "Copy the claude mcp add command",
    stdio: "Stdio bridge (clients without HTTP transport)",
    copyStdio: "Copy the stdio command",
    /** <code> is the word shown on those calls in the log: leave it as it is. */
    stdioAbout:
      "Proxies to this server over HTTP rather than loading models itself, so calls made through it still show up below, tagged <code>stdio</code>.",
    /** Shown instead of all that on a server that takes no agents. */
    unavailable:
      "This server doesn't offer agent connections. To drive Mirli from Claude Code or another MCP client, run it on your own computer.",
  },
  /** For screen readers, after a copy button is pressed. */
  copied: "Copied",

  skills: {
    title: "Skills",
    about:
      "Mirli ships agent skills that teach a connected agent how to use it well — prompting text-to-audio models, checking licences, running a full sound pass over a project. Install them once and any agent that reads skills from this machine picks them up.",
    /** Badge on a skill that is already on this computer. */
    installed: "Installed",
    none: "No bundled skills reported.",
    /** The target is the agent app the skills are installed for. */
    target: "Install target",
    chooseTarget: "Choose a target",
    /** {name} is an agent app that is not on this computer. */
    targetNotFound: "{name} (not found)",
    installAll: "Install all skills",
    /** <code> is a command. */
    terminal: "Or from a terminal: <code>soundbox skills install</code>",
  },

  clients: {
    title: "Connected agents",
    /** <code> is a tool name. */
    empty:
      "No agent has connected yet. Add the endpoint above to your client and call <code>mirli.list_models</code> to check.",
    /** The agent is connected now. */
    active: "active",
    /** {when} is a relative time, e.g. "5m ago". */
    seen: "seen {when}",
    /** Counts on an agent's card. <n> makes the number bold. */
    calls: { one: "<n>{count}</n> call", other: "<n>{count}</n> calls" } as Plural,
    sounds: { one: "<n>{count}</n> sound", other: "<n>{count}</n> sounds" } as Plural,
    sessions: { one: "<n>{count}</n> session", other: "<n>{count}</n> sessions" } as Plural,
    errors: { one: "{count} error ({rate}%)", other: "{count} errors ({rate}%)" } as Plural,
  },

  /** OpenTelemetry export of the calls. */
  telemetry: {
    offer:
      "Want MCP calls in Jaeger, Honeycomb or another OTLP backend? Set a collector endpoint in <link>Settings</link> — no extra install needed.",
    exporting: "Exporting traces + metrics to <code>{endpoint}</code>",
  },

  calls: {
    title: "Recent calls",
    /** Beside the title while an agent is connected. */
    live: "Live",
    search: "Search calls…",
    noMatches: "No calls match “{query}”.",
    empty: "Nothing yet — calls made through the MCP endpoint above show up here in real time.",
    /** In place of the name of an agent that gave none. */
    unknownClient: "unknown",
    /** Labels inside an opened call, each followed by its value. */
    transport: "<name>transport:</name> {value}",
    session: "<name>session:</name> <code>{value}</code>",
    job: "<name>job:</name> <code>{value}</code>",
  },
});
