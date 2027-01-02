/**
 * Bridge to the Tauri desktop shell.
 *
 * The web build runs standalone (no Tauri, no `window.__TAURI_INTERNALS__`),
 * so every call here is guarded by {@link isDesktop} first — invoking on the
 * plain web build would just reject, but callers should never get that far.
 */

import { isTauri, invoke } from "@tauri-apps/api/core";

export function isDesktop(): boolean {
  return isTauri();
}

/** Is Mirli's server on the computer this page is open on? */
export function onServersComputer(): boolean {
  return isDesktop() || /^(localhost|127(\.\d+){3}|\[::1\]|.+\.localhost)$/.test(window.location.hostname);
}

/** Is the backend answering right now? */
export function getBackendHealth(): Promise<boolean> {
  return invoke<boolean>("backend_health");
}

/** Stop whatever backend we own (if any) and start a fresh one. */
export function restartBackend(): Promise<void> {
  return invoke<void>("restart_backend");
}

/** The newer version this copy could install. */
export interface AppUpdate {
  version: string;
  /** The release's changelog section, as Markdown. */
  notes: string;
}

/** Null when there is none, or this copy (a source checkout) can't update itself. */
export function checkAppUpdate(): Promise<AppUpdate | null> {
  return invoke<AppUpdate | null>("check_app_update");
}

/** Download the update and keep it ready. Installs nothing. */
export async function downloadAppUpdate(onPercent: (percent: number) => void): Promise<void> {
  const { listen } = await import("@tauri-apps/api/event");
  const stop = await listen<number>("app-update-progress", (event) => onPercent(event.payload));
  try {
    await invoke<void>("download_app_update");
  } finally {
    stop();
  }
}

/** Install the downloaded update. Mirli closes and reopens on it. */
export function installAppUpdate(): Promise<void> {
  return invoke<void>("install_app_update");
}

/** Which window frame the desktop shell gave us. Decides the title bar's
 *  layout: Windows and Linux windows have no native frame, so the bar draws
 *  its own window buttons on the right; macOS keeps its traffic lights, laid
 *  over the bar's left end. */
export type DesktopPlatform = "windows" | "macos" | "linux";

export function desktopPlatform(): DesktopPlatform {
  const ua = navigator.userAgent;
  if (/Mac/i.test(ua)) return "macos";
  if (/Windows/i.test(ua)) return "windows";
  return "linux";
}

/**
 * The window this page is in, for the title bar's buttons and drag region.
 * Loaded on demand so the web build never pulls the window module in.
 * Every call needs a permission in src-tauri/capabilities/app-window.json.
 */
export async function appWindow() {
  const { getCurrentWindow } = await import("@tauri-apps/api/window");
  return getCurrentWindow();
}

/** An http(s) page on another host. Mirrors `is_off_machine_web_page` in
 *  src-tauri/src/lib.rs: the app's own server (localhost, 127.0.0.1, ::1)
 *  stays in the app. */
export function isOffMachineWebPage(href: string): boolean {
  let url: URL;
  try {
    url = new URL(href, window.location.href);
  } catch {
    return false;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  return !(host === "localhost" || host === "::1" || /^127\./.test(host));
}

/** Open a web page in the person's default browser, where they are signed in. */
export function openInBrowser(url: string): Promise<void> {
  return invoke<void>("open_in_browser", { url });
}

/**
 * Send every link to an off-machine page (the star, About, docs) to the
 * default browser, in a new tab.
 *
 * A link with `target="_blank"` was meant to reach the shell's new-window
 * handler, which opens the browser, but in WebView2 those presses did
 * nothing. So the press is caught here, on the way down, and handed to the
 * shell's `open_in_browser` command instead. The page is served from
 * http://127.0.0.1, which Tauri treats as a remote origin, so the command only
 * works because src-tauri/capabilities/app-window.json grants it (with
 * build.rs declaring it). A link without a target is
 * caught too: followed in place it would swap the app out of its own window.
 * Returns the cleanup.
 */
export function routeExternalLinksToBrowser(): () => void {
  const onPress = (event: MouseEvent) => {
    // Left press, or a middle press (`auxclick`). Right presses open the menu.
    if (event.button !== 0 && event.button !== 1) return;
    if (event.defaultPrevented) return;
    const link = (event.target as Element | null)?.closest?.("a[href]");
    if (!(link instanceof HTMLAnchorElement)) return;
    if (link.hasAttribute("download")) return;
    if (!isOffMachineWebPage(link.href)) return;
    event.preventDefault();
    const href = link.href;
    void openInBrowser(href).catch((err) => {
      // Never let a press vanish: if the command is refused (it was, in 0.7.1
      // and 0.7.2, before capabilities/app-window.json granted it), hand the
      // page to the shell's new-window handler, which opens the browser too.
      console.error("could not open link", err);
      window.open(href, "_blank", "noopener");
    });
  };
  document.addEventListener("click", onPress, true);
  document.addEventListener("auxclick", onPress, true);
  return () => {
    document.removeEventListener("click", onPress, true);
    document.removeEventListener("auxclick", onPress, true);
  };
}
