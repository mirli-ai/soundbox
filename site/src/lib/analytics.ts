/**
 * Named Google Analytics events for the download funnel.
 *
 * GA's own enhanced measurement already records page views (including the
 * router's client-side navigations), scrolls and outbound clicks. What it
 * can't tell apart is the clicks that matter here, so one document-level click
 * listener sorts links into:
 *
 * - `download_click`: a link to an installer or to the latest release on
 *   GitHub, with `platform` worked out from the file name (windows, mac_arm,
 *   mac_intel, or `latest` when it's the releases page). This is the event to
 *   mark as a key event and end funnels on.
 * - `download_page_click`: an internal link to /download, the step before.
 * - `github_click`: any other link to the repository (star, source, issues).
 * - `cloud_waitlist_click`: a link to cloud.mirli.app (the Mirli Cloud waitlist).
 *
 * Every event carries `placement`, which says where on the page the click was:
 * the nearest `data-track` attribute if one is set, else the header, nav,
 * footer or aside it sits in, else the id of the nearest element that has one
 * (`install` on the home page's download section), else `main`. Copying a code block
 * in the docs sends `copy_code` (see docs/interactions.ts).
 *
 * `gtag` exists only on mirli.app (see site/index.html), so all of this does
 * nothing in dev, previews and the prerender.
 */

type Params = Record<string, string | number | undefined>;

declare global {
  interface Window {
    gtag?: (command: "event", name: string, params?: Params) => void;
  }
}

export function track(name: string, params: Params = {}): void {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  window.gtag("event", name, { page_path: window.location.pathname, ...params });
}

const REPO = "github.com/mirli-ai/soundbox";

function platformOf(url: URL): string {
  const file = url.pathname.split("/").pop()?.toLowerCase() ?? "";
  if (file.endsWith(".exe") || file.endsWith(".msi")) return "windows";
  if (file.endsWith(".dmg")) return file.includes("aarch64") || file.includes("arm64") ? "mac_arm" : "mac_intel";
  if (file.endsWith(".appimage") || file.endsWith(".deb") || file.endsWith(".rpm")) return "linux";
  return "latest";
}

function placementOf(el: Element): string {
  const tagged = el.closest<HTMLElement>("[data-track]");
  if (tagged?.dataset.track) return tagged.dataset.track;
  const region = el.closest("header, nav, footer, aside");
  if (region) return region.tagName.toLowerCase();
  const named = el.closest("[id]:not(#root)");
  return named?.id || "main";
}

function onClick(event: MouseEvent): void {
  const link = (event.target as Element | null)?.closest?.("a[href]");
  if (!(link instanceof HTMLAnchorElement)) return;
  let url: URL;
  try {
    url = new URL(link.href, window.location.href);
  } catch {
    return;
  }
  const route = /^#\/(create|stem-splitter|library(?:\/(?:music|speech|sfx))?)(?:\?|$)/.exec(url.hash);
  if (route && (url.pathname.endsWith("/mini/") || url.hostname === "web.mirli.app" || url.port === "5174")) {
    track("web_open_click", { placement: placementOf(link), destination: route[1], source: url.hash.includes("?prompt=") ? "example" : "nav" });
    return;
  }
  const where = { placement: placementOf(link), link_text: link.textContent?.trim().slice(0, 60) };
  const href = `${url.host}${url.pathname}`.toLowerCase();

  if (href.startsWith(`${REPO}/releases/download/`) || href.startsWith(`${REPO}/releases/latest`)) {
    track("download_click", {
      ...where,
      platform: platformOf(url),
      file_name: url.pathname.split("/").pop(),
    });
  } else if (url.host === window.location.host && /^\/download\/?$/.test(url.pathname)) {
    track("download_page_click", where);
  } else if (href.startsWith(REPO)) {
    track("github_click", { ...where, link_url: url.href });
  } else if (url.host === "cloud.mirli.app") {
    track("cloud_waitlist_click", where);
  }
}

let installed = false;

/** Start listening for funnel clicks; safe to call more than once. */
export function installClickTracking(): void {
  if (installed || typeof document === "undefined") return;
  installed = true;
  // Capture phase, so a handler that stops propagation can't hide the click.
  document.addEventListener("click", onClick, { capture: true });
}
