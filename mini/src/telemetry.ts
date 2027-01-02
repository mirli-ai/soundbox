import { validMetric, type Metric } from "./metric-schema";

import { analyticsChoice, chooseAnalytics, isInternal, leaving, prepareBrowser, stopAnalytics, trackMini } from "./analytics";

const preference = "mirli.web.usage";
export const production = typeof location !== "undefined" && import.meta.env.PROD &&
  ["https://mirli.app", "https://web.mirli.app"].includes(location.origin);
export const sharing = production && import.meta.env.VITE_PROMPT_SHARING === "true";
const entry = typeof location !== "undefined" && new URLSearchParams(location.hash.split("?")[1]).has("prompt") ? "example" : "direct";
if (production) {
  prepareBrowser();
  window.addEventListener("storage", () => {
    if (!countsAllowed() || analyticsChoice() !== "on") stopAnalytics();
  });
  window.addEventListener("pagehide", e => {
    if (!e.persisted && countsAllowed() && analyticsChoice() === "on") leaving();
  });
}
export function countsAllowed() {
  try {
    return production && !isInternal() && navigator.doNotTrack !== "1" &&
      !(navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl &&
      localStorage.getItem(preference) !== "off";
  } catch { return false; }
}
export function setCounts(enabled: boolean) {
  if (!enabled) chooseAnalytics(false);
  localStorage.setItem(preference, enabled ? "on" : "off");
}

export function setAnalytics(enabled: boolean) {
  if (enabled && !countsAllowed()) return;
  chooseAnalytics(enabled);
  if (enabled) trackMini("web_open", entry, "none");
}

function post(body: object) {
  return fetch("/api/web-metrics/", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
    credentials: "omit", referrerPolicy: "origin", keepalive: true, redirect: "error",
  });
}

export function count(event: Metric, detail: string, model = "none", file?: string) {
  if (!countsAllowed() || !validMetric(event, model, detail)) return;
  trackMini(event, detail, model, file);
  void post({ event, model, detail }).catch(() => {});
}

export function timing(ms: number) {
  return ms < 1000 ? "under_1s" : ms < 5000 ? "1_5s" : ms < 30000 ? "5_30s" : ms < 120000 ? "30_120s" : "over_120s";
}
let example = "";
export function rememberExample(text: string) { example = text; }
export function promptStats(model: string, text: string) {
  const n = text.trim().length;
  count("render_start", !example ? "typed" : text === example ? "example" : "edited_example", model);
  example = "";
  if (n) count("prompt_length", n <= 40 ? "1_40" : n <= 160 ? "41_160" : n <= 500 ? "161_500" : n <= 2000 ? "501_2000" : "over_2000", model);
}

// Blob URLs stay in memory. Send only the yes/no status shown in the review dialog.
export const exported = new Set<string>();
export async function shareOnce(model: string, prompt: string, downloaded: boolean) {
  if (!sharing) return false;
  const result = await post({ event: "share_prompt", consent: "share_once_v1", model, prompt, exported: downloaded });
  return result.status === 204;
}
