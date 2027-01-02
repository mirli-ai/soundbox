/**
 * Whether the sidebar opens with its labels or folded to icons.
 *
 * Someone new gets the labels: a column of icons means nothing yet. Everyone
 * else gets what they last chose. Folding for the Studio is not a choice and
 * is never saved here.
 */

const KEY = "mirli.sidebar";
/** What the sidebar kit writes. Mirli never read it back before this file, so
 *  it is only used once, to carry an existing user's choice over. */
const OLD_COOKIE = /(?:^|;\s*)sidebar_state=(true|false)/;

export function savedSidebarOpen(): boolean | null {
  try {
    const saved = localStorage.getItem(KEY);
    return saved === "open" ? true : saved === "folded" ? false : null;
  } catch {
    return null;
  }
}

export function saveSidebarOpen(open: boolean): void {
  try {
    localStorage.setItem(KEY, open ? "open" : "folded");
  } catch {
    /* storage blocked: it lasts the session */
  }
}

/** For a browser with nothing saved yet. */
export function firstSidebarOpen(newInstall: boolean, cookie: string): boolean {
  const old = OLD_COOKIE.exec(cookie)?.[1];
  return newInstall || old === "true";
}
