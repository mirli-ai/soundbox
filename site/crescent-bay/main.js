import { mix, tracks } from "./tracks.js";
import { setupLibrary } from "./library.js";
import { playlists, airing, frequencies } from "./schedule.js";

const samples = new Set(["sea", "birds", "click", "cove", "music"]);
const media = new URL("media/", document.baseURI);
const $ = (id) => document.getElementById(id);
let ctx,
  ready,
  beach,
  radio,
  pan,
  low,
  program,
  station = 0,
  lastStation = 1,
  muted = false;
const buffers = { ...tracks };
// Keep the shore and opening song resident. Share pending requests between
// previews and stations, and bound the decoded music cache on phones.
// The radio and the library can share a download. Abandon a superseded
// tune without cancelling a preview of the same sound, or vice versa.
const cache = new Map(),
  pending = new Map();
const siteSongs = new Set(mix.map(([key]) => key));
function releaseTrack(owner, keep) {
  for (const [key, job] of pending) {
    if (key === keep) continue;
    job.users.delete(owner);
    if (!job.users.size) {
      job.controller.abort();
      pending.delete(key);
    }
  }
}
function fetchTrack(id, owner) {
  releaseTrack(owner, id);
  if (!tracks[id] || cache.has(id)) return Promise.resolve();
  const existing = pending.get(id);
  if (existing) {
    existing.users.add(owner);
    return existing.promise;
  }
  const controller = new AbortController(),
    { signal } = controller;
  const url = new URL(
    (siteSongs.has(id) ? "../../music/" : "") + id + ".mp3",
    media,
  );
  const promise = fetch(url, { signal })
    .then(async (response) => {
      if (!response.ok) throw new Error("Could not load " + id);
      const bytes = await response.arrayBuffer();
      if (signal.aborted) return;
      // Long stereo tracks would otherwise cost over 70 MB each at 48 kHz.
      const decoder =
        modest && siteSongs.has(id)
          ? new OfflineAudioContext(2, 1, 24000)
          : ctx;
      const audio = await decoder.decodeAudioData(bytes);
      if (signal.aborted) return;
      cache.set(id, audio);
      while (cache.size > (modest ? 1 : 2))
        cache.delete(cache.keys().next().value);
    })
    .finally(() => {
      if (pending.get(id)?.controller === controller) pending.delete(id);
    });
  pending.set(id, { promise, controller, users: new Set([owner]) });
  return promise;
}
function gain(dest, value) {
  let n = ctx.createGain();
  n.gain.value = value;
  n.connect(dest);
  return n;
}
function play(id, dest, level = 1, loop = false, delay = 0, offset = 0) {
  let s = ctx.createBufferSource(),
    v = gain(dest, level);
  s.buffer = cache.get(id) ?? buffers[id];
  s.loop = loop;
  s.connect(v);
  s.start(ctx.currentTime + delay, offset);
  return { s, v: v.gain };
}
function levels() {
  if (!ready || !ctx) return;
  beach.gain.setTargetAtTime(
    $("surf").value * (station ? 0.46 : 0.85),
    ctx.currentTime,
    0.32,
  );
  radio.gain.setTargetAtTime($("dial").value * 0.96, ctx.currentTime, 0.08);
}
function init() {
  ctx = new AudioContext();
  if (muted) ctx.suspend();
  let limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -6;
  sceneOutput = gain(ctx.destination, 1);
  limiter.connect(sceneOutput);
  beach = gain(limiter, 0);
  pan = ctx.createStereoPanner();
  pan.connect(limiter);
  low = ctx.createBiquadFilter();
  low.connect(pan);
  let high = ctx.createBiquadFilter();
  high.type = "highpass";
  high.frequency.value = 145;
  high.connect(low);
  radio = gain(high, 0);
  let loaded = 0;
  const context = ctx;
  return Promise.all(
    Array.from(samples, async (key) => {
      const response = await fetch(new URL(key + ".mp3", media));
      if (!response.ok) throw new Error("Could not load " + key);
      const decoded = await context.decodeAudioData(
        await response.arrayBuffer(),
      );
      if (context !== ctx) return;
      buffers[key] = decoded;
      const message = "Loading sounds " + ++loaded + " / " + samples.size;
      if (ready) $("begin").textContent = message;
      if ($("library").open) $("libCount").textContent = message;
    }),
  ).then(() => {
    prepareMusic();
    for (let key of ["sea", "cove"]) {
      let b = buffers[key],
        length = b.length - b.sampleRate,
        a = ctx.createBuffer(b.numberOfChannels, length, b.sampleRate);
      for (let c = 0; c < b.numberOfChannels; c++) {
        let d = a.getChannelData(c),
          src = b.getChannelData(c);
        d.set(src.subarray(b.sampleRate));
        for (let i = 0; i < b.sampleRate; i++) {
          let k = ((i / b.sampleRate) * Math.PI) / 2;
          d[length - b.sampleRate + i] =
            d[length - b.sampleRate + i] * Math.cos(k) + src[i] * Math.sin(k);
        }
      }
      buffers[key] = a;
      play(key, beach, key === "sea" ? 0.85 : 0.23, true);
    }
    function gull() {
      let p = ctx.createStereoPanner();
      p.connect(beach);
      p.pan.value = -0.76;
      p.pan.linearRampToValueAtTime(0.46, ctx.currentTime + 7);
      let { s, v } = play("birds", p, 0);
      v.linearRampToValueAtTime(0.15, ctx.currentTime + 1.8);
      v.linearRampToValueAtTime(0, ctx.currentTime + 7);
      s.onended = () => {
        p.disconnect();
        setTimeout(gull, 16000 + Math.random() * 20000);
      };
    }
    setTimeout(gull, 3300);
    let h = (buffers.hiss = ctx.createBuffer(1, 9000, ctx.sampleRate));
    let d = h.getChannelData(0);
    for (let i = 0; i < d.length; i++)
      d[i] = (Math.random() - 0.5) * Math.sin((Math.PI * i) / d.length) ** 2;
  });
}
let request = 0,
  preload;
async function tune(i, fromStart = false) {
  const token = ++request;
  clearTimeout(preload);
  releaseTrack("radio");
  if (!ready) {
    $("begin").innerText = "Loading…";
    ready = ensureAudio();
  }
  if (!muted) ctx.resume();
  try {
    await ready;
  } catch (error) {
    if (token !== request) return;
    console.error(error);
    $("begin").textContent = "Retry listening";
    ready = null;
    return;
  }
  if (token !== request) return;
  document.body.classList.add("live");
  revealHud();
  if (program) {
    program.s.onended = null;
    program.v.cancelScheduledValues(ctx.currentTime);
    program.v.setTargetAtTime(0, ctx.currentTime, 0.02);
    program.s.stop(ctx.currentTime + 0.12);
    program = null;
  }
  if (i || station) play("click", radio, 0.52);
  station = i;
  levels();
  stationControls(i);
  if (i) {
    lastStation = i;
    play("hiss", radio, 0.18);
    broadcast(0.18, fromStart);
  }
  document.body.classList.toggle("on", !!i);
  $("power").setAttribute("aria-label", i ? "Turn radio off" : "Turn radio on");

  document
    .querySelectorAll("nav button:not(#hideMenu)")
    .forEach((b, j) => b.setAttribute("aria-pressed", i === j));
}
$("surf").oninput = $("dial").oninput = levels;
$("mute").onclick = () => {
  muted = !muted;
  if (ctx) {
    if (muted) ctx.suspend();
    else {
      ctx.resume();
      if (station) tune(station);
    }
  }
  $("mute").textContent = muted ? "Unmute" : "Mute all";
  $("mix").classList.toggle("muted", muted);
};

const scene = $("scene"),
  canvas = scene.firstChild,
  img = $("photo"),
  power = $("power");
let x = 0.5,
  y = 0.5,
  z = 1,
  tx = x,
  ty = y,
  tz = z,
  w,
  h,
  left,
  top,
  drag;
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
let draw,
  seaView = false;
const seatsAvailable = ["photo", "woman", "seat3", "seat4", "seat5", "seat6"];
const selectedSeat =
  seatsAvailable[Math.floor(Math.random() * seatsAvailable.length)];
img.src = new URL(
  (selectedSeat === "photo" ? "bay" : selectedSeat) + ".webp",
  media,
).href;
function settings(open) {
  $("panel").hidden = !open;
  $("mix").setAttribute("aria-expanded", open);
}
$("close").onclick = () => settings(false);
const modest =
  (navigator.deviceMemory || 8) <= 4 ||
  (navigator.hardwareConcurrency || 8) <= 4;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let quality = modest ? 0.8 : 1;
const pixels = modest ? 1200000 : 3000000;
let windowStart = 0,
  frames = 0,
  fast = 0,
  stalled = 0;
function sizeBuffer() {
  if (canvas.hidden) return;
  const scale =
    quality *
    Math.min(
      devicePixelRatio,
      Math.sqrt(pixels / (innerWidth * innerHeight)),
      2560 / innerWidth,
      2048 / innerHeight,
    );
  const width = Math.max(1, Math.round(innerWidth * scale)),
    height = Math.max(1, Math.round(innerHeight * scale));
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
}
// Drop resolution quickly under pressure. Require several good windows
// before increasing it again to avoid oscillation on borderline devices.
function adapt(t) {
  if (!windowStart || t - prev > 2500) {
    windowStart = t;
    frames = 0;
    return;
  }
  frames++;
  if (t - windowStart < 1600) return;
  const fps = (1000 * frames) / (t - windowStart);
  stalled = quality <= 0.53 && fps < 9 ? stalled + 1 : 0;
  if (stalled >= 2) {
    stillScene();
    return;
  }
  fast = fps > 53 ? fast + 1 : 0;
  const next = clamp(
    quality *
      (fps < 25
        ? 0.78
        : !reduced.matches && fps < 35
          ? 0.9
          : fast >= 4
            ? 1.08
            : 1),
    0.52,
    1,
  );
  if (next !== quality) {
    quality = next;
    sizeBuffer();
    fast = 0;
  }
  frames = 0;
  windowStart = t;
}
function stillScene() {
  document.body.classList.add("modeled", "still");
  lastWidth = 0;
  canvas.hidden = true;
  canvas.width = canvas.height = 1;
  scene.style.background = "url(" + img.src + ") no-repeat";
  let previous = "";

  draw = (_t, { w, h, left, top }) => {
    const key = [w, h, left, top].map(Math.round).join();
    if (key !== previous) {
      previous = key;
      const target = (id, x, y, width, height) =>
        Object.assign($(id).style, {
          left: left + w * x + "px",
          top: top + h * y + "px",
          width: Math.max(32, w * width) + "px",
          height: Math.max(32, h * height) + "px",
        });
      target("power", 0.719, 0.562, 0.036, 0.062);
      target("tuner", 0.881, 0.604, 0.036, 0.062);
      target("speaker", 0.799, 0.683, 0.188, 0.105);
      target("scale", 0.799, 0.58, 0.13, 0.05);
      $("scale").breaks = [0.752, 0.778, 0.804, 0.83].map((x) => left + w * x);
      scene.style.backgroundSize = w + "px " + h + "px";
      scene.style.backgroundPosition = left + "px " + top + "px";
    }
    return [left + 0.802 * w, top + 0.62 * h, w, h];
  };
}
function resize() {
  sizeBuffer();
  if (!ready) {
    tx = innerWidth < innerHeight ? 0.32 : 0.5;
    ty = 0.45;
  } else if (!seaView) focusRadio(!!station);
}
let prev = 0,
  lastPan = -5,
  lastWidth = 0,
  lastHeight = 0;
function frame(t) {
  if (
    prev &&
    (document.hidden || t - prev < (canvas.hidden || reduced.matches ? 31 : 14))
  ) {
    requestAnimationFrame(frame);
    return;
  }
  if (
    canvas.hidden &&
    prev &&
    Math.abs(tx - x) + Math.abs(ty - y) + Math.abs(tz - z) < 0.00001 &&
    innerWidth === lastWidth &&
    innerHeight === lastHeight
  ) {
    requestAnimationFrame(frame);
    return;
  }
  lastWidth = innerWidth;
  lastHeight = innerHeight;
  if (!canvas.hidden) adapt(t);
  const W = innerWidth,
    H = innerHeight,
    k = 1 - Math.exp(-Math.min(80, t - prev) / (drag ? 28 : 390));
  prev = t;
  x += (tx - x) * k;
  y += (ty - y) * k;
  z += (tz - z) * k;
  w = Math.max(W, (H * img.naturalWidth) / img.naturalHeight) * z;
  h = (w * img.naturalHeight) / img.naturalWidth;
  left = clamp(W * 0.5 - w * x, W - w, 0);
  top = clamp(H * 0.5 - h * y, H - h, 0);
  const view = { quality, w, h, left, top, ready, station, lastStation };
  let result;
  try {
    result = draw(t, view);
  } catch (error) {
    console.warn(error);
    stillScene();
    result = draw(t, view);
  }
  const [rx] = result;
  if (pan && !muted && ready && Math.abs(rx / W - lastPan) > 0.0005) {
    lastPan = rx / W;
    let side = clamp((rx - W * 0.5) / W, -0.5, 0.5);
    pan.pan.setTargetAtTime(side * 1.24, ctx.currentTime, 0.06);
    low.frequency.setTargetAtTime(
      8500 - 7500 * Math.abs(side),
      ctx.currentTime,
      0.09,
    );
  }
  requestAnimationFrame(frame);
}
function focusRadio(on) {
  seaView = false;
  $("look").textContent = "Sea view";
  tx = on ? 0.8 : innerWidth < innerHeight ? 0.32 : 0.5;
  ty = on ? 0.647 : 0.46;
  tz = on
    ? Math.min(1.93, Math.max(1, (innerWidth / innerHeight) * 1.94))
    : innerWidth < innerHeight
      ? 1
      : 1.085;
}
$("look").onclick = () => {
  if (seaView) return focusRadio(!!station);
  seaView = true;
  $("look").textContent = station ? "Radio view" : "Seat view";
  tx = innerWidth < innerHeight ? 0.58 : 0.46;
  ty = 0.37;
  tz = 1.72;
};
function select(i, fromMenu = false) {
  settings(false);
  if (fromMenu && i) {
    // Keep the view steady while hopping stations. Only frame the radio
    // gently when leaving Beach, and respect a closer user-selected zoom.
    if (!station && !seaView && !reduced.matches && tz <= 1.1) {
      const portrait = innerWidth < innerHeight;
      tx = portrait ? 0.75 : 0.625;
      ty = 0.54;
      tz = portrait ? 1.075 : 1.22;
    }
    $("look").textContent = seaView ? "Radio view" : "Sea view";
  } else focusRadio(i > 0);
  tune(i);
}
$("begin").onclick = () => select(0);

document
  .querySelectorAll("nav button:not(#hideMenu)")
  .forEach((b, i) => (b.onclick = () => select(i, true)));
// Anchor zoom under the midpoint, then rebase a one-finger pan when
// either finger lifts. Pointer capture keeps gestures on the scene.
const pointers = new Map();
function gesture() {
  const [a, b] = pointers.values();
  if (!a) return null;
  return b
    ? {
        x: (a.x + b.x) / 2,
        y: (a.y + b.y) / 2,
        span: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
      }
    : { ...a, span: 0 };
}
function anchor() {
  const g = gesture();
  drag = g && { ...g, u: (g.x - left) / w, v: (g.y - top) / h, zoom: z };
  if (g) {
    tx = x = (innerWidth / 2 - left) / w;
    ty = y = (innerHeight / 2 - top) / h;
    tz = z;
  }
}
function screenPoint(e) {
  return { x: e.clientX, y: e.clientY };
}
document.addEventListener(
  "pointerdown",
  (e) => {
    if (
      !document.body.classList.contains("live") ||
      e.button !== 0 ||
      !e.target.closest("#scene,#power,.part")
    )
      return;
    if (e.target.closest("#power,.part") && e.pointerType !== "touch") return;
    const control = e.target.closest("#power,.part");
    pointers.set(e.pointerId, screenPoint(e));
    if (control && pointers.size === 1) return;
    settings(false);
    for (const id of pointers.keys()) scene.setPointerCapture(id);
    anchor();
  },
  { capture: true },
);
scene.onpointermove = (e) => {
  if (!drag || !pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, screenPoint(e));
  const g = gesture();
  if (g.span && drag.span) tz = clamp((drag.zoom * g.span) / drag.span, 1, 2.6);
  const ratio = tz / z;
  tx = clamp(drag.u + (innerWidth / 2 - g.x) / (w * ratio), 0, 1);
  ty = clamp(drag.v + (innerHeight / 2 - g.y) / (h * ratio), 0, 1);
};
function releasePointer(e) {
  if (!pointers.delete(e.pointerId) || !drag) return;
  if (pointers.size) anchor();
  else drag = null;
}
for (const type of ["pointerup", "pointercancel"])
  document.addEventListener(type, releasePointer, true);
scene.onlostpointercapture = releasePointer;
window.addEventListener("blur", () => {
  pointers.clear();
  drag = null;
});
scene.onwheel = (e) => {
  if (ready) tz = clamp(tz - e.deltaY * 0.001, 1, 2.6);
};
const menu = $("showMenu");
try {
  menu.checked = localStorage.getItem("crescentBay.menu") !== "hidden";
} catch {}
function syncMenu() {
  document.body.classList.toggle("no-menu", !menu.checked);
}
syncMenu();
$("hideMenu").onclick = () => {
  menu.click();
  $("mix").focus({ preventScroll: true });
};
menu.onchange = () => {
  syncMenu();
  try {
    localStorage.setItem(
      "crescentBay.menu",
      menu.checked ? "visible" : "hidden",
    );
  } catch {}
};
$("mix").onclick = () => settings($("panel").hidden);
$("full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
window.onkeydown = (e) => {
  if (
    !document.body.classList.contains("scene-ready") ||
    $("story").open ||
    $("library").open
  )
    return;
  if (e.key !== "Escape" && ["INPUT", "SELECT"].includes(e.target.tagName))
    return;
  if (/^[0-5]$/.test(e.key)) select(+e.key);
  if (e.key === "Escape") {
    if (!$("panel").hidden) settings(false);
    else focusRadio(false);
  }
  if (e.key === "ArrowRight") focusRadio(true);
  if (e.key === "ArrowLeft") focusRadio(false);
  if (e.key.toLowerCase() === "r") power.click();
};
async function enterBay() {
  try {
    let gl;
    try {
      gl = canvas.getContext("webgl2", { alpha: false, antialias: !modest });
    } catch {
      gl = null;
    }
    const [renderer] = await Promise.all([
      gl ? import("./ocean.js").catch(() => null) : null,
      $("mark")
        .decode()
        .catch(() => null),
      img.decode(),
      document.fonts.load("800 21px Display").catch(() => []),
    ]);
    $("loadMessage").textContent = "Preparing the scene\u2026";
    window.onresize = resize;
    resize();
    x = tx;
    y = ty;
    if (renderer && $("mark").naturalWidth) {
      try {
        draw = renderer.createRenderer(
          canvas,
          img,
          selectedSeat,
          $,
          gl,
          modest,
        );
        canvas.addEventListener("webglcontextlost", stillScene, { once: true });
      } catch (error) {
        console.warn(error);
        stillScene();
      }
    } else stillScene();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    frame(performance.now());
    document.body.classList.add("scene-ready");
    revealHud();
  } catch (error) {
    console.error(error);
    $("loadMessage").textContent =
      "The beach couldn\u2019t load. Check your connection.";
    $("arrival").classList.add("failed");
  }
}
enterBay();

function bindKnob(id, isTune) {
  const el = $(id);
  let gesture,
    dragged = false;
  function shift(n) {
    if (isTune) select(1 + (((station || lastStation) - 1 + n + 5) % 5));
    else {
      $("dial").value = clamp(Number($("dial").value) + n * 0.05, 0, 1);
      levels();
    }
  }
  el.onpointerdown = (e) => {
    if (e.button !== 0 || pointers.size > 1) return;
    el.setPointerCapture(e.pointerId);
    dragged = false;
    gesture = { x: e.clientX, y: e.clientY };
  };
  el.onpointermove = (e) => {
    if (!gesture) return;
    let d = e.clientX - gesture.x - (e.clientY - gesture.y);
    if (Math.abs(d) < (isTune ? 32 : 7)) return;
    dragged = true;
    gesture = { x: e.clientX, y: e.clientY };
    shift(Math.sign(d));
  };
  el.onclick = (e) => {
    if (e.detail && dragged) {
      dragged = false;
      return;
    }
    gesture = null;
    if (isTune) station ? shift(1) : select(lastStation);
    else select(station ? 0 : lastStation);
  };
  el.onlostpointercapture = () => (gesture = null);
  el.onpointerup = () => (gesture = null);
  el.onpointercancel = () => (gesture = null);
  el.onwheel = (e) => {
    e.preventDefault();
    shift(-Math.sign(e.deltaY));
  };
  el.onkeydown = (e) => {
    if (e.key.startsWith("Arrow")) {
      e.stopPropagation();
      e.preventDefault();
      shift(["ArrowRight", "ArrowUp"].includes(e.key) ? 1 : -1);
    }
  };
}
bindKnob("power", false);
bindKnob("tuner", true);
$("scale").onclick = (e) => {
  select(
    e.detail ? 1 + $("scale").breaks.filter((x) => e.clientX >= x).length : 2,
  );
};
$("speaker").onclick = () => select(station ? 0 : lastStation);

// Pick the initial Surf Club position once. All subsequent tunes follow elapsed time.
let firstMusic = true;
const shifts = playlists.map(() => 0);
const clockSeconds = () => Date.now() / 1000;
const currentProgram = (i, delay) =>
  airing(i, buffers, clockSeconds() + delay + shifts[i]);
async function broadcast(delay, fromStart = false) {
  const i = station,
    list = playlists[i];
  if (i === 1 && firstMusic) {
    firstMusic = false;
    shifts[i] =
      buffers.music.duration * (0.12 + 0.38 * Math.random()) -
      clockSeconds() -
      delay;
  }
  if (fromStart) shifts[i] = -(clockSeconds() + delay);
  let { index, offset, spans } = currentProgram(i, delay);
  if (
    spans[index] - offset < 0.02 ||
    offset >= buffers[list[index][0]].duration - 0.02
  ) {
    delay += spans[index] - offset;
    index = (index + 1) % list.length;
    offset = 0;
  }
  const [key, title] = list[index];
  if (tracks[key] && !cache.has(key)) {
    const token = request;
    const deadline = clockSeconds() + delay;
    $("status").textContent = "Tuning in...";
    try {
      await fetchTrack(key, "radio");
    } catch (error) {
      if (token === request)
        $("status").textContent = "Offline? Select station to retry";
      return;
    }
    // Re-read the live clock in case the track changed during the download.
    if (token === request) broadcast(Math.max(0, deadline - clockSeconds()));
    return;
  }
  program = play(
    key,
    radio,
    siteSongs.has(key) ? 0.54 : key === "lagoon" ? 1.19 : i === 1 ? 0.99 : 1,
    false,
    delay,
    offset,
  );
  const playing = program;
  const t = ctx.currentTime + delay,
    level = playing.v.value;
  playing.v.setValueAtTime(0, t);
  playing.v.linearRampToValueAtTime(
    level,
    t + Math.min(0.04, (buffers[key].duration - offset) * 0.35),
  );
  playing.v.setTargetAtTime(
    0,
    t + Math.max(0.01, buffers[key].duration - offset - 0.04),
    0.009,
  );
  // Warm only the next clip near the end of the current one.
  const next = list[(index + 1) % list.length][0];
  if (next !== key && tracks[next] && !navigator.connection?.saveData) {
    clearTimeout(preload);
    preload = setTimeout(
      () => {
        if (program === playing && !muted)
          fetchTrack(next, "radio").catch(() => {});
      },
      1000 * Math.max(0, buffers[key].duration - offset - 7),
    );
  }
  playing.s.onended = () => {
    clearTimeout(preload);
    if (program === playing && station === i) broadcast(0);
  };
  $("status").textContent =
    (i === 2 ? "Island Talk · " : "") + title + " · " + frequencies[i] + " FM";
}
function skip(step) {
  const i = station,
    list = playlists[i];
  if (!list.length) return;
  const { index, spans } = currentProgram(i, 0.18);
  const next = (index + step + list.length) % list.length;
  shifts[i] =
    spans.slice(0, next).reduce((a, b) => a + b, 0) - clockSeconds() - 0.18;
  tune(i);
}
// Trim quiet lead-ins and tails before computing the station's duration.
function prepareMusic() {
  const id = "music";
  const b = buffers[id],
    channel = b.getChannelData(0),
    span = Math.floor(b.sampleRate * 0.04);
  const quiet = (start) => {
    let total = 0;
    for (let j = 0; j < span; j++) total += channel[start + j] ** 2;
    return total / span < 0.00038;
  };
  let start = 0,
    end = b.length;
  while (start < span * 75 && quiet(start)) start += span;
  while (end > b.length - span * 75 && quiet(end - span)) end -= span;
  if (!start && end === b.length) return;
  let trimmed = ctx.createBuffer(b.numberOfChannels, end - start, b.sampleRate);
  for (let ch = 0; ch < b.numberOfChannels; ch++)
    trimmed.copyToChannel(b.getChannelData(ch).subarray(start, end), ch);
  buffers[id] = trimmed;
}
function stationControls(i) {
  $("now").classList.toggle("playlist", i === 1 || i === 2 || i === 5);
  $("now").classList.toggle("feature", i === 4);
  const type = i === 2 ? "caller" : "track";
  $("prev").title = "Previous " + type;
  $("next").title = "Next " + type;
  $("prev").setAttribute("aria-label", $("prev").title);
  $("next").setAttribute("aria-label", $("next").title);
  if (!i) $("status").textContent = "Waves & gulls";
}
function pitch() {
  settings(false);
  $("story").showModal();
}
$("read").onclick = $("logo").onclick = pitch;
$("dismiss").onclick = () => $("story").close();
$("story").onclick = (e) => {
  if (e.target === $("story")) $("story").close();
};
$("listen").onclick = () => {
  $("story").close();
  focusRadio(true);
  tune(4, true);
};
$("prev").onclick = () => skip(-1);
$("next").onclick = () => skip(1);

let loading, sceneOutput;
function ensureAudio() {
  if (!loading)
    loading = init().catch((error) => {
      ctx.close();
      ctx = null;
      loading = null;
      throw error;
    });
  return loading;
}
setupLibrary({
  $,
  settings,
  load: ensureAudio,
  fetchTrack: (id) => fetchTrack(id, "preview"),
  release: () => releaseTrack("preview"),
  buffers,
  isMuted: () => muted,
  now: () => ctx.currentTime,
  quiet: (value) =>
    sceneOutput.gain.setTargetAtTime(value ? 0 : 1, ctx.currentTime, 0.012),
  start: (id, offset) => {
    ctx.resume();
    return play(
      id,
      ctx.destination,
      siteSongs.has(id) ? 0.41 : 0.76,
      false,
      0,
      offset,
    ).s;
  },
});

let hudTimer;
function revealHud() {
  clearTimeout(hudTimer);
  document.body.classList.remove("hud-idle");
  hudTimer = setTimeout(() => {
    if (
      document.body.classList.contains("scene-ready") &&
      (!ready || document.body.classList.contains("live")) &&
      $("panel").hidden &&
      !document.querySelector("dialog[open]")
    ) {
      document.body.classList.add("hud-idle");
    }
  }, 10000);
}
for (const type of [
  "pointermove",
  "pointerdown",
  "pointerup",
  "wheel",
  "keydown",
  "click",
  "input",
  "focusin",
  "close",
]) {
  document.addEventListener(type, revealHud, { capture: true, passive: true });
}
revealHud();
