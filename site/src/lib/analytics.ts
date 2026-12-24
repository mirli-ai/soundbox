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
 * The shared lander template adds its path as `lander` on every event.
 * Its other links send lander_link_click or download_picker_click. Sample
 * buttons measure intent (sample_play_click), not successful playback.
 * Film starts count once per mounted video, and FAQ opens exclude closes.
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
  const lander = document.querySelector<HTMLElement>("[data-lander]")?.dataset.lander;
  window.gtag("event", name, {
    page_path: window.location.pathname,
    ...(lander ? { lander } : {}),
    ...params,
  });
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
  const target = event.target;
  if (!(target instanceof Element)) return;
  const lander = target.closest("[data-lander]");
  if (lander) {
    const button = target.closest<HTMLElement>("button");
    const placement = placementOf(button ?? target);
    if (button?.dataset.sample && button.getAttribute("aria-pressed") === "false") {
      track("sample_play_click", { placement, sample_id: button.dataset.sample });
    } else if (button?.closest("#connect")) {
      track("copy_command_click", { placement });
    } else if (button?.closest("#scene") && button.getAttribute("aria-pressed") !== "true") {
      track(button.hasAttribute("aria-pressed") ? "reader_play_click" : "reader_open_click", { placement });
    }
  }
  const link = target.closest("a[href]");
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
  } else if (url.host === window.location.host && /^\/(?:[a-z]{2}(?:-[a-z]+)?\/)?download\/?$/i.test(url.pathname)) {
    track("download_page_click", where);
  } else if (href.startsWith(REPO)) {
    track("github_click", { ...where, link_url: url.href });
  } else if (url.host === "cloud.mirli.app") {
    track("cloud_waitlist_click", where);
  } else if (
    lander && url.origin === location.origin &&
    url.pathname === location.pathname && url.hash === "#download"
  ) {
    track("download_picker_click", where);
  } else if (lander) {
    track("lander_link_click", {
      ...where,
      destination: (url.origin === location.origin ? "" : url.host) + url.pathname + url.hash,
    });
  }
}

let installed = false;

/** Start listening for funnel clicks; safe to call more than once. */
export function installClickTracking(): void {
  if (installed || typeof document === "undefined") return;
  installed = true;
  // Capture phase, so a handler that stops propagation can't hide the click.
  document.addEventListener("click", onClick, { capture: true });
  document.addEventListener("playing", (event) => {
    const video = event.target;
    if (video instanceof HTMLVideoElement && video.closest("[data-lander]") && !video.dataset.tracked) {
      video.dataset.tracked = "true";
      track("film_start", { placement: placementOf(video) });
    }
  }, true);
  document.addEventListener("toggle", (event) => {
    const item = event.target;
    if (item instanceof HTMLDetailsElement && item.open && item.closest("[data-lander] #questions")) {
      track("faq_open", {
        placement: "questions",
        question: item.dataset.question?.slice(0, 100),
      });
    }
  }, true);
}
