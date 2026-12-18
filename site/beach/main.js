import { setupLibrary } from "./library.js";
import { playlists, airing, frequencies } from "./schedule.js";

const samples = new Set([
  "sea",
  "birds",
  "click",
  "cove",
  ...playlists.flat().map(([id]) => id),
]);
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
const buffers = {};
function gain(dest, value) {
  let n = ctx.createGain();
  n.gain.value = value;
  n.connect(dest);
  return n;
}
function play(id, dest, level = 1, loop = false, delay = 0, offset = 0) {
  let s = ctx.createBufferSource(),
    v = gain(dest, level);
  s.buffer = buffers[id];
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
let request = 0;
async function tune(i, fromStart = false) {
  const token = ++request;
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
    .querySelectorAll("nav button")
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
function resize() {
  let scale = Math.min(devicePixelRatio, 2304 / innerWidth, 1800 / innerHeight);
  canvas.width = innerWidth * scale;
  canvas.height = innerHeight * scale;
  if (!ready) {
    tx = innerWidth < innerHeight ? 0.32 : 0.5;
    ty = 0.45;
  } else if (!seaView) focusRadio(!!station);
}
let prev = 0;
function frame(t) {
  const W = innerWidth,
    H = innerHeight,
    k = 1 - Math.exp(-Math.min(80, t - prev) / (drag ? 40 : 260));
  prev = t;
  x += (tx - x) * k;
  y += (ty - y) * k;
  z += (tz - z) * k;
  w = Math.max(W, (H * img.naturalWidth) / img.naturalHeight) * z;
  h = (w * img.naturalHeight) / img.naturalWidth;
  left = clamp(W * 0.5 - w * x, W - w, 0);
  top = clamp(H * 0.5 - h * y, H - h, 0);
  const [rx, ry, rw, rh] = draw(t, {
    w,
    h,
    left,
    top,
    ready,
    station,
    lastStation,
  });
  if (!document.body.classList.contains("modeled"))
    Object.assign(power.style, {
      left: rx + "px",
      top: ry + "px",
      width: 0.211 * rw + "px",
      height: 0.205 * rh + "px",
    });
  if (pan) {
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
function select(i) {
  settings(false);
  focusRadio(i > 0);
  tune(i);
}
$("begin").onclick = () => select(0);

document
  .querySelectorAll("nav button")
  .forEach((b, i) => (b.onclick = () => select(i)));
scene.onpointerdown = (e) => {
  if (!ready) return;
  settings(false);
  scene.setPointerCapture(e.pointerId);
  drag = [
    e.clientX,
    e.clientY,
    (innerWidth / 2 - left) / w,
    (innerHeight / 2 - top) / h,
  ];
  tx = x = drag[2];
  ty = y = drag[3];
};
scene.onpointermove = (e) => {
  if (!drag) return;
  if (Math.hypot(e.clientX - drag[0], e.clientY - drag[1]) > 12)
    tz = Math.max(tz, 1.28);
  tx = clamp(drag[2] + (drag[0] - e.clientX) / w, 0, 1);
  ty = clamp(drag[3] + (drag[1] - e.clientY) / h, 0, 1);
};
scene.onlostpointercapture = () => (drag = null);
scene.onwheel = (e) => {
  if (ready) tz = clamp(tz - e.deltaY * 0.001, 1, 2);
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
  if (/^[0-4]$/.test(e.key)) select(+e.key);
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
    const [renderer] = await Promise.all([
      import("./ocean.js"),
      $("mark").decode(),
      img.decode(),
      document.fonts.load("800 21px Display").catch(() => []),
    ]);
    $("loadMessage").textContent = "Preparing the scene\u2026";
    window.onresize = resize;
    resize();
    x = tx;
    y = ty;
    draw = renderer.createRenderer(canvas, img, selectedSeat, $);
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
    if (isTune) select(1 + (((station || lastStation) - 1 + n + 4) % 4));
    else {
      $("dial").value = clamp(Number($("dial").value) + n * 0.05, 0, 1);
      levels();
    }
  }
  el.onpointerdown = (e) => {
    if (e.button !== 0) return;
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
const shifts = [0, 0, 0, 0, 0];
const clockSeconds = () => Date.now() / 1000;
const currentProgram = (i, delay) =>
  airing(i, buffers, clockSeconds() + delay + shifts[i]);
function broadcast(delay, fromStart = false) {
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
  program = play(
    key,
    radio,
    key === "lagoon" ? 1.19 : i === 1 ? 0.99 : 1,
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
  playing.s.onended = () => {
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
  for (const [id] of playlists[1]) {
    if (id === "spot") continue;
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
    if (!start && end === b.length) continue;
    let trimmed = ctx.createBuffer(
      b.numberOfChannels,
      end - start,
      b.sampleRate,
    );
    for (let ch = 0; ch < b.numberOfChannels; ch++)
      trimmed.copyToChannel(b.getChannelData(ch).subarray(start, end), ch);
    buffers[id] = trimmed;
  }
}
function stationControls(i) {
  $("now").classList.toggle("playlist", i === 1 || i === 2);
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
  buffers,
  isMuted: () => muted,
  now: () => ctx.currentTime,
  quiet: (value) =>
    sceneOutput.gain.setTargetAtTime(value ? 0 : 1, ctx.currentTime, 0.012),
  start: (id, offset) => {
    ctx.resume();
    return play(id, ctx.destination, 0.76, false, 0, offset).s;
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
