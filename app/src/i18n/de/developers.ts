import type { Messages } from "../en";

const developers: Messages["developers"] = {
  seo: {
    title: "Mirli für Entwickler und KI-Agenten: MCP-Server, HTTP-API und Installation",
    description:
      "Alles, was ein KI-Agent zum Installieren und Steuern von Mirli braucht, auf einer Seite: Installation per Desktop-App, Docker oder Quellcode, MCP-Konfiguration für Claude Code, Cursor, VS Code und Codex, jedes MCP-Tool, die HTTP-API mit curl, Umgebungsvariablen und Hardwaregrenzen.",
  },
  hero: {
    eyebrow: "Entwickler · für KI-Agenten",
    title: "Alles, was ein Agent braucht, um Mirli zu betreiben",
    summary:
      "Mirli ist eine kostenlose Open-Source-App (MIT), die Soundeffekte, Musik, Sprache und geklonte Stimmen auf deinem eigenen Rechner aus Open-Weight-Modellen generiert. Die Inferenz läuft lokal über die audio.cpp-Engine auf einem NVIDIA-, Apple- oder CPU-Backend, es gibt also kein Konto, keinen API-Key und keine Kosten pro Generierung. Ein lokaler Serverprozess stellt die Desktop- und Web-Oberfläche, eine HTTP-API und einen MCP-Server bereit, alle unter 127.0.0.1:17494, und jedes Ergebnis ist eine WAV-Datei auf der Festplatte mit absolutem Pfad.",
    identifiers:
      "Einige Bezeichner haben den alten Namen behalten, und genau die tippst du ein: Die MCP-Tools heißen <code>soundbox.*</code>, die CLI <code>soundbox</code> und das Image <code>{image}</code>. Die Umgebungsvariablen heißen <code>MIRLI_*</code>; die alten Namen <code>SOUNDBOX_*</code> funktionieren weiterhin und sind die einzigen, die 0.5.0 und älter lesen. Version {version}.",
    connect: "MCP-Server verbinden",
    markdown: "Diese Seite als Markdown",
  },
  facts: [
    { label: "Server" },
    { label: "MCP-Endpunkt", value: "`{url}` (Streamable HTTP)" },
    { label: "Health-Check" },
    {
      label: "Authentifizierung",
      value:
        "Standardmäßig keine; der Server bindet an Loopback. Setz `MIRLI_API_TOKEN`, um `Authorization: Bearer <token>` zu verlangen.",
    },
    { label: "Ausgabe", value: "WAV-Dateien auf der lokalen Festplatte, als absolute Pfade zurückgegeben" },
    { label: "Lizenz", value: "MIT (die App). Jedes Modell hat seine eigene Lizenz." },
    { label: "Docker-Image", value: "`{image}:latest` (amd64), `:cuda` für NVIDIA" },
    { label: "Quellcode" },
  ],
  nav: {
    label: "Auf dieser Seite",
  },
  sections: {
    install: "Installation",
    connect: "MCP-Server verbinden",
    tools: "MCP-Tools ({count})",
    api: "HTTP-API",
    env: "Umgebungsvariablen",
    limits: "Hardware und Grenzen",
    docs: "Vollständige Dokumentation",
  },
  copy: {
    step: "Kopieren: {title}",
    config: "Konfiguration für {client} kopieren",
    configFile: "Konfigurationsdatei für {client} kopieren",
  },
  install: {
    intro:
      "Drei Wege. Alle drei enden beim selben Server unter 127.0.0.1:17494, der zugleich der MCP-Server ist.",
    paths: {
      desktop: {
        title: "Desktop-App (Windows, macOS)",
        when: "Der eigene Rechner einer Person mit Windows 10/11 x64 oder macOS (Apple Silicon oder Intel).",
        steps: [
          "Lade den passenden Installer von https://mirli.app/download/ herunter (das neueste GitHub-Release: eine `x64-setup.exe`, eine `aarch64.dmg` oder eine `x64.dmg`) und führe ihn aus. Die App bringt ihr eigenes Node und ihren eigenen Server mit.",
          "Der Windows-Installer ist noch nicht signiert, deshalb zeigt der erste Start SmartScreen. Ein Agent kann das nicht wegklicken; bitte die Person, es zu bestätigen. Die macOS-App ist signiert und notarisiert.",
          "Bei geöffneter App antwortet der Server unter `127.0.0.1:17494`:",
        ],
      },
      docker: {
        title: "Docker (Linux-Server, NAS, gemietete GPU)",
        when: "Ein Rechner ohne Bildschirm. Server und Web-Oberfläche in einem Container, keine Desktop-App. Fertige Images gibt es nur für amd64.",
        steps: [
          "CPU-Image, Port nur auf Loopback veröffentlicht:",
          "NVIDIA-GPU (braucht das NVIDIA Container Toolkit und einen Treiber mit Unterstützung für CUDA 12.9, bei GeForce 575 oder neuer):",
          "Die audio.cpp-Runtime ist bereits im Image. Lade ein Modell innerhalb des Containers:",
          "Jedes Release ist auch mit seiner Version getaggt (`:vX.Y.Z`, `:vX.Y.Z-cuda`). Ohne gesetztes `MIRLI_API_TOKEN` gibt es keine Authentifizierung, veröffentliche `0.0.0.0:17494` also nie ohne Token oder einen authentifizierenden Proxy. Wer `/mcp` unter einem anderen Namen als localhost erreichen will, muss diesen Namen in `MIRLI_ALLOWED_HOSTS` eintragen.",
        ],
      },
      source: {
        title: "Aus dem Quellcode (Linux oder jedes andere Betriebssystem)",
        when: "Linux-Desktops, Entwicklung oder arm64. Braucht Node 22.12+ und git. Die CLI ist nicht auf npm veröffentlicht.",
        steps: [
          "Klonen, bauen, die audio.cpp-Runtime für diesen Rechner installieren und den Server starten:",
          "`npx mirli` startet den Server auf Port 17494 und liefert die Web-App unter derselben Adresse aus. `npx mirli --help` listet die Unterbefehle auf.",
        ],
      },
    },
    rulesTitle: "Regeln für einen Agenten, der Mirli installiert",
    rules: [
      "Prüf zuerst die Hardware. `GET /api/health` meldet `device` (`cuda`, `metal` oder `cpu`), `gpu_name`, `vram_total_mb` und `vram_free_mb`.",
      "Sag vor dem Download, was jedes Modell kostet: `GET /api/models` liefert `vram_estimate_mb`, `license.name` und `license.commercial` (`yes`, `conditional` oder `no`). Warte auf ein Ja.",
      "Akzeptiere nie eine Modelllizenz im Namen der Person.",
      "Verwende bereits installierte Gewichte weiter; sie liegen unter `~/.mirli/models` und werden von allen Profilen gemeinsam genutzt.",
      "Ändere keine Netzwerk- oder Firewall-Einstellungen. Der Server bindet an Loopback und braucht keine offenen Ports.",
    ],
    walkthrough: "Die vollständige Anleitung: <link>docs/INSTALL-AGENT.md</link>.",
  },
  connect: {
    intro:
      "Ein Endpunkt, <code>{url}</code>, über Streamable HTTP, standardmäßig ohne Key. Die App oder der <code>soundbox</code>-Server muss laufen.",
    orIn: "Oder in {where}:",
    source: "Syntax aus <docs>der Doku von {client}</docs>.",
    clients: {
      "claude-code": {
        where: "In einem Terminal ausführen",
        note: 'Füg `--scope user` hinzu, damit es in jedem Projekt verfügbar ist. Mit Access-Token ergänzt du `--header "Authorization: Bearer <token>"`.',
      },
      cursor: {
        where: "`~/.cursor/mcp.json` (alle Projekte) oder `.cursor/mcp.json` (ein Projekt)",
        install: "Zu Cursor hinzufügen",
      },
      vscode: {
        where: "In einem Terminal ausführen",
        file: "`.vscode/mcp.json`",
        install: "Zu VS Code hinzufügen",
      },
      codex: {
        where: "In einem Terminal ausführen",
        file: "`~/.codex/config.toml`",
      },
      gemini: {
        where: "In einem Terminal ausführen",
        file: "`~/.gemini/settings.json` (`httpUrl` ist Streamable HTTP; `url` hieße SSE)",
      },
      zed: {
        where: "Die `settings.json` von Zed",
      },
      stdio: {
        where: "`claude_desktop_config.json` oder die eigene MCP-Konfiguration des Clients",
        note: "Die Konfigurationsdatei von Claude Desktop nimmt stdio-Server, und seine Custom Connectors verbinden sich aus der Cloud von Anthropic, die 127.0.0.1 nicht erreichen kann. Die stdio-Bridge leitet auf den laufenden Server weiter und lädt keine Modelle. Sie braucht einen Quellcode-Checkout nach `npm run build` und einen absoluten Pfad und deckt sechs Tools ab: `generate`, `enhance_prompt`, `list_models`, `list_sounds`, `get_sound` und `delete_sound`. Für den Rest nimm HTTP. `MIRLI_URL` und `MIRLI_API_TOKEN` richten sie auf einen anderen Server aus.",
      },
    },
    notes: [
      "Der MCP-Server läuft im Hauptprozess von Mirli. Es gibt keinen separaten Daemon: Läuft die App oder der `soundbox`-Server, sind die Tools da; wenn nicht, schlägt die Verbindung fehl.",
      "Die URL hat keinen abschließenden Schrägstrich.",
      "Der Servername in den Konfigurationen oben (`soundbox`) ist nur die Bezeichnung auf Client-Seite; die Tools heißen `soundbox.*`, egal wie du ihn nennst.",
      "Generiert wird nacheinander: eine GPU, ein Job zur Zeit. Parallele Aufrufe landen in der Warteschlange. Für mehrere Takes einer Idee nimm `variations`.",
      "Tool-Aufrufe blockieren, bis das Audio auf der Festplatte liegt, und geben absolute Dateipfade zurück, über MCP gibt es also keine Job-ID abzufragen.",
      "Lizenzen gelten pro Modell. `mirli.list_models` meldet `commercial_use` als yes, conditional oder no; prüf das, bevor du für kommerzielle Arbeit generierst.",
      "Optionale Agent-Skills werden mit dem Server ausgeliefert: `mirli skills install` kopiert sie nach `~/.claude/skills/` (`--target cursor` für `~/.cursor/skills/`).",
    ],
  },
  tools: {
    intro:
      "Beim Build aus dem Quellcode des Servers gelesen, diese Liste ist also genau das, was der Server registriert. Die Beschreibungen sind die, die der Server an das Modell schickt. <code>?</code> markiert ein optionales Argument. Die gruppierte Übersicht findest du in der <reference>MCP-Referenz</reference>.",
    noArgs: "Keine Argumente.",
  },
  api: {
    intro:
      "Derselbe Server, ohne MCP. Praktisch für Skripte, Game-Engines und alles, was kein MCP-Client ist.",
    rules: [
      "Basis-URL `http://127.0.0.1:17494`, JSON rein und raus.",
      "Der `Host`-Header muss `localhost`, `127.0.0.1` oder `[::1]` sein (oder ein Name in `MIRLI_ALLOWED_HOSTS`); alles andere ergibt `403`. Das blockiert DNS-Rebinding.",
      "`POST`, `PUT`, `PATCH` und `DELETE` unter `/api/` brauchen `Content-Type: application/json` (oder bei Uploads einen rohen Audio-Typ) oder einen `X-Soundbox`-Header, sonst gibt es `403`.",
      "Ist `MIRLI_API_TOKEN` gesetzt, brauchen `/api/*`, `/v1/*`, `/mcp`, `/files` und `/artwork` den Header `Authorization: Bearer <token>`; `GET /api/health` bleibt offen.",
    ],
    examples: [
      {
        title: "Läuft es, und auf welcher Hardware?",
        text: "Version, `device` (`cuda`, `metal` oder `cpu`), GPU-Name, VRAM, geladenes Modell und Länge der Warteschlange. Bleibt auch mit gesetztem Token offen.",
      },
      {
        title: "Welche Modelle gibt es?",
        text: "Jedes aktivierte Modell mit `status` (`installed`, `loaded`, …), Lizenz, `max_duration_s` und `vram_estimate_mb`.",
      },
      {
        title: "Ein Modell herunterladen",
        text: "Gibt `202 { job_id }` zurück. Ein POST ohne JSON-Body braucht den Header `X-Soundbox`.",
      },
      {
        title: "Rendern und die WAV in einem Aufruf zurückbekommen",
        text: "`POST /api/render` führt einen Job aus, wartet und antwortet mit `200 audio/wav`. Der Body ist ein `/api/generate`- oder `/api/speak`-Body. `400` bei ungültiger Eingabe, `429` bei voller Warteschlange.",
      },
      {
        title: "Eine Generierung einreihen und den Job verfolgen",
        text: "`POST /api/generate` gibt `202 { job_id }` zurück. Frag `GET /api/jobs/{id}` ab (oder `GET /api/jobs/{id}/events` für Server-Sent Events), bis `status` gleich `done` ist, und lies dann `result.sounds`.",
      },
      {
        title: "Einen Sound und seine Datei finden",
        text: "`GET /api/sounds` durchsucht die Library; jeder Sound enthält `path` (absolut) und `duration_s`.",
      },
      {
        title: "Sprache streamen, während sie entsteht",
        text: '`POST /api/speak/stream` sendet Server-Sent Events mit Base64-kodiertem 16-Bit-PCM oder rohes PCM mit `format: "pcm"`. Kein Job: Der Stream belegt die GPU, kommt nie in die Warteschlange (`409`, wenn sie belegt ist), und das Schließen der Verbindung bricht ihn ab.',
      },
    ],
    reference: "Jede Route mit Bodies und Antworten: <link>die HTTP-API-Referenz</link>.",
  },
  env: {
    intro: "Beim Build aus der Tabelle auf <link>der Seite zu den Umgebungsvariablen</link> gelesen.",
  },
  limits: [
    { label: "NVIDIA-GPU", value: "CUDA. Für die verifizierten Modelle reichen ein paar GB VRAM; MiniMax Music 3 will etwa 10 GB." },
    { label: "Apple Silicon", value: "Metal, mit Installern für Apple Silicon und Intel." },
    {
      label: "AMD- oder Intel-GPU",
      value: "Läuft auf der CPU, außer `MIRLI_AUDIOCPP_BACKEND=vulkan` ist gesetzt. Vulkan ist für die verifizierten Modelle noch nicht bestätigt.",
    },
    { label: "Keine GPU", value: "Funktioniert, nur langsam: Ein Clip, der auf einer GPU Sekunden dauert, braucht auf der CPU Minuten." },
    { label: "Festplatte", value: "Modellgewichte sind jeweils ein bis zehn Gigabyte groß und liegen unter `~/.mirli/models`." },
    { label: "Cliplänge", value: "`duration_s` 0,5–300, begrenzt auf das eigene `max_duration_s` des Modells (siehe `mirli.list_models`)." },
    { label: "Parallelität", value: "Ein Job zur Zeit pro GPU; der Rest wartet in der Schlange. Streams warten nie und antworten mit `409`, wenn die GPU belegt ist." },
    { label: "Lange Renders", value: "`/api/render` hält den Request offen. Hinter einem Proxy mit ~100 s Timeout nimm `/api/generate` und verfolge den Job." },
    { label: "Plattformen", value: "Desktop-Installer für Windows 10/11 x64, macOS und Linux x64 (AppImage, .deb). Linux arm64 läuft aus dem Quellcode oder per Docker. Docker-Images gibt es nur für amd64." },
  ],
  docs: {
    items: [
      { label: "Installation mit einem Coding-Agenten", blurb: "Die Schritt-für-Schritt-Anleitung, geschrieben für einen Agenten." },
      { label: "Installation", blurb: "Die CLI, audio.cpp-Backends, Modelle, Docker, Access-Tokens, jede Umgebungsvariable." },
      { label: "MCP-Referenz", blurb: "Jedes Tool mit Argumenten, die stdio-Bridge, Telemetrie, Skills." },
      { label: "HTTP-API", blurb: "Jede Route, Request-Regeln, Job- und Modellformate." },
      { label: "Sprach-Streaming", blurb: "SSE- und rohe PCM-Sprachstreams, mit Client-Beispielen." },
      { label: "audio.cpp", blurb: "Die native Engine, ihre Backends und wie du eines auswählst." },
      { label: "Modelle", blurb: "Jedes Modell, das Mirli ausführt, mit seiner Lizenz." },
    ],
    filesTitle: "Maschinenlesbare Dateien",
    files: [
      "Derselbe Inhalt als reines Markdown.",
      "Eine kuratierte Übersicht der Website für Sprachmodelle (llmstxt.org).",
      "Diese Seite plus die MCP-, API- und Installationsdoku in einer Datei.",
      "Der Eintrag des Servers in der MCP Registry.",
      "Wie man den Code baut, testet und ändert, für Coding-Agenten.",
    ],
  },
};

export default developers;
