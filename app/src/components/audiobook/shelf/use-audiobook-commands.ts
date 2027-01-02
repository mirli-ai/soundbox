/** Command palette rows for audiobooks: new, import, and one per book. */

import { useMemo } from "react";
import { useNavigate } from "react-router-dom";

import type { Command } from "@/components/command-palette";
import { useText } from "@/i18n/app";
import { audiobookText } from "@/i18n/en/app/audiobook";
import { fmt } from "@/i18n/format";
import { bookProgress } from "@/lib/audiobook-api";
import { useBooks, useCreateBook } from "@/lib/audiobook-queries";

export function useAudiobookCommands(enabled: boolean): Command[] {
  const { audiobooks: group, commands: t } = useText(audiobookText);
  const navigate = useNavigate();
  const books = useBooks(enabled);
  const create = useCreateBook();
  const createBook = create.mutate;
  return useMemo(
    () => [
      {
        id: "audiobook:new",
        label: t.newBook,
        keywords: "new book narrate audiobook",
        group,
        run: () => createBook({}, { onSuccess: (book) => navigate(`/audiobooks/${book.id}`) }),
      },
      {
        id: "audiobook:import",
        label: t.importManuscript,
        detail: t.importDetail,
        keywords: "audiobook book epub docx pdf import manuscript",
        group,
        run: () => navigate("/audiobooks?import=1"),
      },
      ...(books.data ?? []).map((book) => ({
        id: `audiobook:${book.id}`,
        label: fmt(t.open, { title: book.title }),
        detail: fmt(t.detail, { author: book.author ?? t.audiobook, percent: bookProgress(book) }),
        keywords: `open audiobook book ${book.series ?? ""} ${book.genres.join(" ")}`,
        group,
        run: () => navigate(`/audiobooks/${book.id}`),
      })),
    ],
    [books.data, createBook, group, navigate, t],
  );
}
