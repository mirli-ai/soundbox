/** Where a tour opens when it is started from another page. */

import { api, studioPath } from "@/lib/api";
import { audiobookApi } from "@/lib/audiobook-api";
import { listenApi } from "@/lib/listen-api";

/** The editor on the most recently edited book, or the shelf when there is none yet. */
export async function recentBookEditor(): Promise<string> {
  const books = await audiobookApi.listBooks().catch(() => []);
  const recent = [...books].sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at))[0];
  return recent ? `/audiobooks/${encodeURIComponent(recent.id)}` : "/audiobooks";
}

/** The Listen page of the most recently edited book that has audio, or the shelf. */
export async function recentListenBook(): Promise<string> {
  const books = await listenApi.shelf().catch(() => []);
  const voiced = books.filter((b) => b.playable_chapters > 0).sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0];
  return voiced ? `/listen/${encodeURIComponent(voiced.id)}` : "/listen";
}

/** The most recently edited studio story, or the studio's list when there is none yet. */
export async function recentStory(): Promise<string> {
  const stories = await api.listStories().catch(() => []);
  const recent = [...stories].sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at))[0];
  return recent ? studioPath(recent) : "/studio";
}

/** A story open in the studio. */
export const isStudioStory = (pathname: string) => /^\/studio\/(script|music)\/[^/]+$/.test(pathname);

/** An audiobook editor page. */
export const isBookEditor = (pathname: string) => /^\/audiobooks\/[^/]+$/.test(pathname);
