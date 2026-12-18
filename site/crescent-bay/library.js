import { mix } from "./tracks.js";
export const catalog = [
  ["sea", "Breaking waves", "SFX", "Beach", "Stable Audio 3"],
  ["music", "Surf Club", "Music", "Surf Club", "ACE-Step"],
  ["talk", "June", "Speech", "Island Talk", "Chatterbox"],
  ["cove", "Cove ambience", "SFX", "Beach", "Stable Audio 3"],
  ["birds", "Passing gulls", "SFX", "Beach", "Stable Audio 3"],
  ["click", "Radio dial click", "SFX", "Radio", "Stable Audio 3"],
  ["hiss", "Tuning static", "SFX", "Radio", "Web Audio"],
  ["lagoon", "Lagoon Caf\u00e9", "Music", "Surf Club", "MiniMax Music 3"],
  ["summer", "Summer Nights", "Music", "Surf Club", "MiniMax Music 3"],
  ["ben", "Ben", "Speech", "Island Talk", "Chatterbox"],
  ["caller", "Lou", "Speech", "Island Talk", "Chatterbox"],
  ["nell", "Nell", "Speech", "Island Talk", "Chatterbox"],
  ["news", "Bay News", "Speech", "News", "Chatterbox"],
  ["spot", "Mirli break", "Speech", "Surf Club / Island Talk", "Chatterbox"],
  ["riptide", "Riptide Run", "Music", "Surf Club", "ACE-Step"],
  ["salty", "Salt in My Hair", "Music", "Surf Club", "ACE-Step"],
  ["point", "Last Light at the Point", "Music", "Surf Club", "ACE-Step"],
  ...mix.map(([id, title]) => [id, title, "Music", "Mirli Mix", "ACE-Step XL"]),
  ["about", "Inside Mirli", "Speech", "About", "Chatterbox"],
];
function clock(t, duration = t) {
  if (duration < 10) return t.toFixed(1) + "s";
  return Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
}
function measure(buffer) {
  const data = buffer.getChannelData(0);
  const peaks = Array.from({ length: 11 }, (_, i) => {
    let peak = 0;
    for (
      let j = Math.floor((i * data.length) / 11);
      j < ((i + 1) * data.length) / 11;
      j += 8
    )
      peak = Math.max(peak, Math.abs(data[j]));
    return peak;
  });
  return peaks;
}
function waveform(buffer) {
  const peaks = buffer.peaks ?? measure(buffer);
  const max = Math.max(...peaks, 0.001);
  return peaks
    .map(
      (p) => '<i style="height:' + Math.round(3 + (25 * p) / max) + 'px"></i>',
    )
    .join("");
}
export function setupLibrary({
  $,
  settings,
  load,
  fetchTrack,
  release,
  buffers,
  start,
  now,
  quiet,
  isMuted,
}) {
  const modal = $("library"),
    rows = $("soundRows"),
    seek = $("seekSound"),
    player = $("player");
  let current,
    source,
    started,
    frame,
    kind = "All";
  const buttons = [];
  function update() {
    const t = source ? now() - started : Number(seek.value);
    seek.value = t;
    $("elapsed").textContent =
      clock(t, Number(seek.max)) + " / " + clock(Number(seek.max));
    if (source) frame = requestAnimationFrame(update);
  }
  let attempt = 0;
  function pause() {
    attempt++;
    release();
    cancelAnimationFrame(frame);
    if (source) {
      source.onended = null;
      source.stop();
      source = null;
      quiet(false);
      current.classList.remove("playing");
    }
    $("preview").textContent = "\u25b6";
    $("preview").setAttribute("aria-label", "Play");
  }
  function reset() {
    pause();
    current?.classList.remove("current");
    current = null;
    player.hidden = true;
  }
  async function resume() {
    pause();
    if (isMuted()) {
      $("selection").textContent = "Unmute in Settings to listen";
      return;
    }
    if (Number(seek.value) >= Number(seek.max)) seek.value = 0;
    const token = attempt;
    const id = current.dataset.id;
    $("selection").textContent = "Loading...";
    try {
      await fetchTrack(id);
    } catch {
      if (token === attempt) $("selection").textContent = "Press play to retry";
      return;
    }
    if (token !== attempt || !modal.open) return;
    $("selection").textContent = current.dataset.title;
    quiet(true);
    started = now() - Number(seek.value);
    source = start(current.dataset.id, Number(seek.value));
    source.onended = () => {
      pause();
      seek.value = 0;
      update();
    };
    current.classList.add("playing");
    $("preview").textContent = "\u275a\u275a";
    $("preview").setAttribute("aria-label", "Pause");
    update();
  }
  function toggle() {
    if (source) pause();
    else resume();
  }
  $("preview").onclick = toggle;
  seek.oninput = () => {
    if (source) resume();
    else update();
  };
  function filter() {
    let count = 0;
    const term = $("findSound").value.trim().toLowerCase();
    for (const [i, button] of buttons.entries()) {
      const [, title, type, station, model] = catalog[i];
      button.hidden =
        (kind !== "All" && type !== kind) ||
        ![title, type, station, model].join(" ").toLowerCase().includes(term);
      if (!button.hidden) count++;
      else if (current === button) reset();
    }
    $("libCount").textContent =
      "Crescent Bay \u00b7 " +
      (count
        ? count + (count === 1 ? " sound" : " sounds")
        : "No matching sounds");
    rows.scrollTop = 0;
  }
  function populate() {
    for (const [id, title, type, station, model] of catalog) {
      const b = buffers[id],
        row = document.createElement("button");
      row.className = "soundRow";
      row.dataset.id = id;
      row.dataset.title = title;
      row.innerHTML =
        '<span class="waveTile" aria-hidden="true">' +
        waveform(b) +
        '</span><span class="clipName">' +
        title +
        "<em>" +
        type +
        " &middot; " +
        station +
        '</em></span><span class="model">' +
        model +
        "</span><time>" +
        clock(b.duration) +
        "</time>";
      row.onclick = () => {
        if (current === row) return toggle();
        reset();
        current = row;
        row.classList.add("current");
        $("selection").textContent = title;
        player.hidden = false;
        seek.max = b.duration;
        seek.value = 0;
        resume();
      };
      buttons.push(row);
      rows.append(row);
    }
    filter();
  }
  $("findSound").oninput = filter;
  for (const tab of $("kinds").children)
    tab.onclick = () => {
      for (const other of $("kinds").children)
        other.setAttribute("aria-pressed", other === tab);
      kind = tab.textContent;
      filter();
    };
  $("browse").onclick = $("explore").onclick = async () => {
    settings(false);
    modal.showModal();
    if (buttons.length) return;
    $("libCount").textContent = "Loading sounds\u2026";
    try {
      await load();
    } catch {
      $("libCount").textContent =
        "Could not load sounds. Reopen the library to retry.";
      return;
    }
    if (!buttons.length) populate();
  };
  $("exitLib").onclick = () => modal.close();
  modal.onclick = (e) => {
    if (e.target === modal) modal.close();
  };
  modal.onclose = reset;
}
