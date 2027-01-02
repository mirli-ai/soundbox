/**
 * A release's changelog section as plain headings and items.
 *
 * The notes are Markdown written to a fixed shape (docs/RELEASING.md):
 * `### Added` and friends over bullet lists. Only those are kept. The Screens
 * section, and the installer paragraph the release workflow adds at the end,
 * are for the release page.
 */
export interface NotesSection {
  title: string;
  items: string[];
}

const plain = (text: string) =>
  text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\s*\(\[#\d+\]\([^)]*\)\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\*\*|`/g, "")
    .trim();

export function parseReleaseNotes(markdown: string): NotesSection[] {
  const sections: NotesSection[] = [];
  let current: NotesSection | null = null;
  for (const line of markdown.split(/\r?\n/)) {
    const heading = /^#{2,3}\s+(.+)$/.exec(line);
    if (heading) {
      current = { title: plain(heading[1]!), items: [] };
      sections.push(current);
      continue;
    }
    const item = /^[-*]\s+(.+)$/.exec(line);
    const text = item ? plain(item[1]!) : "";
    if (text) current?.items.push(text);
  }
  return sections.filter((s) => s.items.length > 0);
}
