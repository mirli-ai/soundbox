import type { agentsText } from "../../en/app/agents";
import type { TranslationOf } from "../../messages";

const agents: TranslationOf<typeof agentsText> = {
  title: "Agenten",
  intro:
    "Mirli ist dafür gebaut, von KI-Agenten über MCP gesteuert zu werden, nicht nur über diese App. Diese Seite ist die Leitstelle dafür: wer sich verbunden hat, was aufgerufen wurde und wie es lief.",

  stats: {
    calls: "Aufrufe (24 Std.)",
    callsHint: "{count} insgesamt",
    sounds: "Sounds über MCP",
    soundsHint: "in der Bibliothek",
    active: "Aktive Agenten",
    activeHint: "{count} insgesamt verbunden",
    errors: "Fehler",
    errorsHint: "letzter Aufruf {when}",
  },

  tabs: {
    overview: "Übersicht",
    skills: "Skills",
  },

  connect: {
    title: "Agenten verbinden",
    http: "Streamable HTTP (empfohlen)",
    copyEndpoint: "MCP-Endpunkt kopieren",
    copyClaude: "Befehl „claude mcp add“ kopieren",
    stdio: "Stdio-Brücke (Clients ohne HTTP-Transport)",
    copyStdio: "Stdio-Befehl kopieren",
    stdioAbout:
      "Leitet über HTTP an diesen Server weiter, statt selbst Modelle zu laden. Aufrufe darüber erscheinen also trotzdem unten, markiert mit <code>stdio</code>.",
    unavailable:
      "Dieser Server bietet keine Agentenverbindungen an. Um Mirli aus Claude Code oder einem anderen MCP-Client zu steuern, lass es auf deinem eigenen Computer laufen.",
  },
  copied: "Kopiert",

  skills: {
    title: "Skills",
    about:
      "Mirli bringt Agent-Skills mit, die einem verbundenen Agenten zeigen, wie er es gut einsetzt: Text-to-Audio-Modelle prompten, Lizenzen prüfen, einen kompletten Sound-Durchgang für ein Projekt machen. Einmal installiert, nutzt sie jeder Agent, der Skills von diesem Rechner liest.",
    installed: "Installiert",
    none: "Keine mitgelieferten Skills gemeldet.",
    target: "Installationsziel",
    chooseTarget: "Ziel auswählen",
    targetNotFound: "{name} (nicht gefunden)",
    installAll: "Alle Skills installieren",
    terminal: "Oder im Terminal: <code>soundbox skills install</code>",
  },

  clients: {
    title: "Verbundene Agenten",
    empty:
      "Noch kein Agent verbunden. Füg den Endpunkt oben in deinem Client hinzu und ruf zur Probe <code>mirli.list_models</code> auf.",
    active: "aktiv",
    seen: "zuletzt {when}",
    calls: { one: "<n>{count}</n> Aufruf", other: "<n>{count}</n> Aufrufe" },
    sounds: { one: "<n>{count}</n> Sound", other: "<n>{count}</n> Sounds" },
    sessions: { one: "<n>{count}</n> Sitzung", other: "<n>{count}</n> Sitzungen" },
    errors: { one: "{count} Fehler ({rate} %)", other: "{count} Fehler ({rate} %)" },
  },

  telemetry: {
    offer:
      "Du willst MCP-Aufrufe in Jaeger, Honeycomb oder einem anderen OTLP-Backend sehen? Leg in den <link>Einstellungen</link> einen Collector-Endpunkt fest, eine weitere Installation ist nicht nötig.",
    exporting: "Traces und Metriken werden an <code>{endpoint}</code> exportiert",
  },

  calls: {
    title: "Letzte Aufrufe",
    live: "Live",
    search: "Aufrufe suchen…",
    noMatches: "Keine Aufrufe passen zu „{query}“.",
    empty: "Noch nichts. Aufrufe über den MCP-Endpunkt oben erscheinen hier in Echtzeit.",
    unknownClient: "unbekannt",
    transport: "<name>Transport:</name> {value}",
    session: "<name>Sitzung:</name> <code>{value}</code>",
    job: "<name>Job:</name> <code>{value}</code>",
  },
};

export default agents;
