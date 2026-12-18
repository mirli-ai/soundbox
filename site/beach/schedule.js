import { mix } from "./tracks.js";
export const frequencies = [0, 90.5, 94.5, 98.5, 102.5, 106.5];
export const playlists = [
  [],
  [
    ["music", "Surf Club"],
    ["riptide", "Riptide Run"],
    ["lagoon", "Lagoon Café"],
    ["salty", "Salt in My Hair"],
    ["summer", "Summer Nights"],
    ["point", "Last Light at the Point"],
    ["spot", "Mirli break"],
  ],
  [
    ["talk", "June"],
    ["ben", "Ben"],
    ["caller", "Lou"],
    ["nell", "Nell"],
    ["spot", "Mirli break"],
  ],
  [["news", "Bay News"]],
  [["about", "Inside Mirli"]],
  mix,
];

const gaps = [0, 0.08, 0.34, 0.6, 0.8, 0.08];

// Cached durations keep the dial live without downloading every song. This
// resolves a return after several broadcasts or an entire playlist loop.
export function airing(station, buffers, elapsed) {
  const spans = playlists[station].map(
    ([id]) => buffers[id].duration + gaps[station],
  );
  const period = spans.reduce((a, b) => a + b, 0);
  let offset = ((elapsed % period) + period) % period;
  let index = 0;
  while (index < spans.length - 1 && offset >= spans[index])
    offset -= spans[index++];
  return { index, offset, spans };
}
