export const frequencies = [0, 90.5, 95.5, 100.5, 105.5];
export const playlists = [
  [],
  [
    ["music", "Surf Club"],
    ["lagoon", "Lagoon Café"],
    ["summer", "Summer Nights"],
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
];

const gaps = [0, 0.08, 0.34, 0.6, 0.8];

// Use the duration the browser decoded, including any trims. This also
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
