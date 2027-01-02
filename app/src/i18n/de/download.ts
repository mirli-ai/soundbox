import type { Messages } from "../en";

const download: Messages["download"] = {
  seo: {
    title: "Mirli kostenlos herunterladen für Windows, macOS und Linux",
    description:
      "Lade die Desktop-App Mirli für Windows 10/11, macOS oder Linux herunter. Kostenlos, Open Source, kein Konto. Modelle werden direkt in der App heruntergeladen.",
  },
  hero: {
    latest: "Neueste",
    free: "Kostenlos und Open Source",
    headline: ["Die kostenlose Open-Source-Alternative", "zu ElevenLabs und Suno"],
    lede: "Soundeffekte, Musik und Stimmen.",
    downloadMirli: "Mirli herunterladen",
    oneInstaller: "Ein Installer, alles drin",
    everyPlatform: "alle Plattformen",
    cloud: "keine GPU? Mirli Cloud",
  },
  star: "Auf GitHub einen Stern geben",
  installers: {
    label: "Installation",
    title: "Wähl deine Plattform",
    body: "Ein Installer, in dem alles steckt. Modelle werden in der App heruntergeladen, wenn du sie zum ersten Mal nutzt. Mirli hieß früher Soundbox.",
    yours: "Deins",
    latestRelease: "Neuestes Release",
    windows:
      "Windows warnt eventuell, weil der Installer noch nicht signiert ist. Wähle <b>Weitere Informationen</b> und dann <b>Trotzdem ausführen</b>.",
    mac:
      "Öffne die .dmg-Datei und ziehe die App in den Ordner <b>Programme</b>. Sie ist signiert und von Apple notarisiert.",
    linux:
      "Unter Linux? Im <latest>neuesten Release</latest> gibt es ein AppImage und ein .deb. Ältere Builds findest du auf der <releases>Releases-Seite</releases>.",
  },
  cloud: {
    soon: "Demnächst",
    title: "Keine Grafikkarte?",
    body: "Mirli Cloud führt die Modelle für dich aus, im Browser oder in der App, und du zahlst nur für das, was du erstellst. Trag dich in die Warteliste ein, wir schreiben dir einmal, wenn es losgeht.",
    cta: "Auf die Warteliste",
  },
  proof: {
    label: "Im Paket",
    title: "Sieh es dir in Aktion an",
    body: "Ein dreißigsekündiger Blick auf die App, mit Live-Zahlen von GitHub.",
    video:
      "Mirli in dreißig Sekunden: einen Prompt eintippen, Soundeffekte, Musik und Stimmen hören, Modelle wechseln",
    stars: "GitHub-Sterne",
    downloads: "Installer-Downloads insgesamt",
    latestDownloads: "{count} für {version}",
    forks: "Forks",
    inside: {
      app: "<title>Die Desktop-App</title> <rest>mit ihrem lokalen Server. Nichts verlässt deinen Rechner.</rest>",
      engine: "<title>audio.cpp</title> <rest>als native Engine. Kein Python zu installieren.</rest>",
      mcp: "<title>Ein MCP-Server</title> <rest>damit auch Claude Code und Cursor Sounds machen können.</rest>",
    },
  },
  outro: {
    title: "Offen entwickelt.",
    body: "Lies den Code, melde ein Issue, schick einen Pull Request. Ein Stern hilft der nächsten Person, das Projekt zu finden.",
    issues: "Issues",
  },
  timeline: {
    label:
      "Eine Studio-Timeline in Mirli: vier Spuren mit generierten Soundeffekten (ein Atmo-Bett, Schritte, Tür- und Glas-Impacts und zwei entworfene Riser), zeitlich angeordnet, während ein Playhead darüber läuft.",
    window: "Studio: jeder Sound, den du generierst, arrangiert",
  },
  siteVideo: {
    fallback: "Video herunterladen",
  },
};

export default download;
