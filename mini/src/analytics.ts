import { validMetric, type Metric } from "./metric-schema";

const measurement = "G-5W1V4DQH4T";
const preference = "mirli.web.analytics";
const internal = "mirli.web.internal";
const firstDay = "mirli.web.firstDay";
const generated = "mirli.web.generated";
const lastDay = "mirli.web.lastDay";
const loads = new Set<string>();
const takes = new Set<string>();
let frame: HTMLIFrameElement | undefined;
let send: ((name: string, fields: Record<string, string>) => void) | undefined;
let queue: [string, Record<string, string>][] = [];

export function isInternal() {
  return localStorage.getItem(internal) === "1";
}

export function prepareBrowser() {
  try {
    const value = new URLSearchParams(location.search).get("mirli_internal");
    if (value === "1") localStorage.setItem(internal, "1");
    if (value === "0") localStorage.removeItem(internal);
  } catch { /* countsAllowed fails closed */ }
}

export function analyticsChoice() {
  try { return localStorage.getItem(preference); } catch { return "off"; }
}

export function stopAnalytics() {
  frame?.remove();
  frame = send = undefined;
  queue = [];
  loads.clear();
  takes.clear();
}

export function chooseAnalytics(enabled: boolean) {
  if (!enabled) stopAnalytics();
  localStorage.setItem(preference, enabled ? "on" : "off");
  if (!enabled) for (const key of [firstDay, lastDay, generated]) localStorage.removeItem(key);
}

function emit(name: string, fields: Record<string, string> = {}) {
  if (send) send("mini_" + name, fields);
  else if (queue.length < 100) queue.push(["mini_" + name, fields]);
}

// Keep enhanced measurement away from editor fields, file links and hash routes.
// Only the empty, fixed-URL document loads the Google tag.
function connect() {
  const el = document.createElement("iframe");
  frame = el;
  el.hidden = true;
  el.title = "Mirli usage analytics";
  el.referrerPolicy = "no-referrer";
  el.src = import.meta.env.BASE_URL + "measure/";
  el.onload = () => {
    if (el !== frame || !el.contentWindow || analyticsChoice() !== "on" || isInternal()) return;
    const win = el.contentWindow as Window & { dataLayer?: unknown[] };
    if (win.location.href !== el.src) return;
    const layer = win.dataLayer = [] as unknown[];
    function tag(..._args: unknown[]) { layer.push(arguments); }
    tag("consent", "default", { analytics_storage: "granted", ad_storage: "denied",
      ad_user_data: "denied", ad_personalization: "denied" });
    tag("js", new Date());
    let referrer = "";
    try {
      const url = new URL(document.referrer);
      if (url.protocol === "https:") referrer = url.origin + "/";
    } catch { /* direct navigation */ }
    tag("config", measurement, {
      send_page_view: false, page_location: location.origin + import.meta.env.BASE_URL,
      page_referrer: referrer, page_title: "Mirli Web", allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
    send = (name, fields) => tag("event", name, { ...fields, send_to: measurement });
    for (const [name, fields] of queue) send(name, fields);
    queue = [];
    const script = win.document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + measurement;
    win.document.head.appendChild(script);
  };
  document.body.appendChild(el);
}

function visit() {
  const day = Math.floor(Date.now() / 86400000);
  const first = localStorage.getItem(firstDay);
  if (first === null) {
    localStorage.setItem(firstDay, String(day));
    emit("first_open");
  } else {
    emit(day > Number(first) ? "return_open" : "repeat_open");
    if (localStorage.getItem(lastDay) !== String(day)) {
      const age = day - Number(first);
      if (age === 1 || age === 7) emit("day_" + age);
    }
  }
  localStorage.setItem(lastDay, String(day));
}

export function rememberTake(file: string) {
  if (frame) takes.add(file);
}

export function trackMini(event: Metric, detail: string, model: string, file?: string) {
  if (!validMetric(event, model, detail) || analyticsChoice() !== "on") return;
  try {
    if (isInternal()) return;
    if (!frame) connect();
    const fields = { model_id: model, action_detail: detail };
    if (event === "web_open") {
      visit();
      emit("entry_" + detail);
    }
    if (event === "model_load") loads.add(model);
    if (event === "model_failed" || event === "model_ready") loads.delete(model);
    if (event === "model_failed") emit(detail === "cancelled" ? "load_cancelled" : "load_error", fields);
    const split = model === "mirli-stereo" || model === "browser-htdemucs";
    if (event === "render_start" && !split) emit("generation_start", fields);
    if (event === "render_done" && !split) {
      emit("generation", fields);
      if (!localStorage.getItem(generated)) {
        localStorage.setItem(generated, "1");
        emit("first_generation", fields);
      }
    }
    if (event === "audio_export" && detail !== "error" && file && takes.delete(file)) {
      emit("generated_export", fields);
    }
    if (event !== "prompt_length" && event !== "model_terms") emit(event, fields);
  } catch { /* Analytics must never interrupt audio work. */ }
}

export function leaving() {
  if (send) for (const model of loads) emit("load_abandoned", { model_id: model });
  loads.clear();
}
