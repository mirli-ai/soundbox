// Shared by the website, browser app and desktop. Load the images on demand.
const portraits = import.meta.glob<string>("../stock-voices/*.webp", {
  eager: true, import: "default", query: "?url&no-inline",
});

export function stockPortrait(id?: string | null) {
  return id ? portraits["../stock-voices/" + id + ".webp"] : undefined;
}
