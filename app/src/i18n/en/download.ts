/**
 * Strings for the /download page (site/src/routes/download.tsx), with the two
 * components only it uses: the studio banner (components/timeline-banner.tsx)
 * and the film's frame (components/site-video.tsx).
 *
 * Platform names and the plain "Download" button are in `common.platforms` and
 * `common.downloadCta`. The ticker's prompts stay in English: they are what is
 * typed into a model.
 */
export default {
  seo: {
    title: "Download Mirli for Windows, macOS and Linux | Mirli",
    description:
      "Download the Mirli desktop app for Windows 10/11, macOS or Linux. Free, open source, no account. Models download from inside the app.",
  },
  hero: {
    /** Shown in the badge until the release's own tag arrives. */
    latest: "Latest",
    free: "Free and open source",
    /**
     * The headline, one entry per line. Each word rises in on its own, split
     * at the spaces.
     */
    headline: ["A free, open-source alternative", "to ElevenLabs and Suno"],
    lede: "Sound effects, music and voices.",
    /** The main button when the visitor's system could not be guessed. */
    downloadMirli: "Download Mirli",
    oneInstaller: "One installer, everything inside",
    everyPlatform: "every platform",
    cloud: "no GPU? Mirli Cloud",
  },
  star: "Star on GitHub",
  installers: {
    label: "Install",
    title: "Pick your platform",
    body: "One installer with everything inside. Models download from the app the first time you use them. Mirli was formerly Soundbox.",
    /** On the card for the visitor's own system. */
    yours: "Yours",
    latestRelease: "Latest release",
    /** Until the Windows installer is signed. Button names as Windows shows them; English where unconfirmed. */
    windows:
      "Windows may warn that the installer isn't signed yet. Choose <b>More info</b>, then <b>Run anyway</b>.",
    /** From 0.8.0 the macOS app is signed and notarized. */
    mac:
      "Open the .dmg and drag the app to <b>Applications</b>. It is signed and notarized by Apple.",
    linux:
      "On Linux? The <latest>latest release</latest> has an AppImage and a .deb. Older builds are on the <releases>releases page</releases>.",
  },
  cloud: {
    /** After "Mirli Cloud /". */
    soon: "Coming soon",
    title: "No graphics card?",
    body: "Mirli Cloud runs the models for you, from your browser or the app, and you pay only for what you make. Join the waitlist and we'll email you once, when it opens.",
    cta: "Join the waitlist",
  },
  proof: {
    label: "In the box",
    title: "Watch it work",
    body: "A thirty-second look at the app, with live numbers from GitHub.",
    video:
      "Mirli in thirty seconds: type a prompt, hear sound effects, music and voices, switch models",
    stars: "GitHub stars",
    downloads: "Total installer downloads",
    latestDownloads: "{count} for {version}",
    forks: "Forks",
    /** What is in the installer, by id: `<title>` is set in bold, `<rest>` muted. */
    inside: {
      app: "<title>The desktop app</title> <rest>and its local server. Nothing leaves your machine.</rest>",
      engine: "<title>audio.cpp</title> <rest>the native engine. No Python to install.</rest>",
      mcp: "<title>An MCP server</title> <rest>so Claude Code and Cursor can make sound too.</rest>",
    },
  },
  outro: {
    title: "Built in the open.",
    body: "Read the code, file an issue, send a pull request. A star helps the next person find it.",
    issues: "Issues",
  },
  /** components/timeline-banner.tsx. The lane and clip names are the app's and stay English. */
  timeline: {
    label:
      "A Mirli studio timeline: four lanes of generated sound effects — an ambience bed, footsteps, door and glass impacts, and two designed risers — arranged in time as a playhead moves across them.",
    window: "Studio — every sound you generate, arranged",
  },
  /** components/site-video.tsx. */
  siteVideo: {
    /** Inside the video element, for a browser that cannot play it. */
    fallback: "Download the video",
  },
};
