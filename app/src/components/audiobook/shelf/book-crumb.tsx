/** Breadcrumb tail for `/audiobooks/:id`: "Audiobooks / <book title>". */

import { Link } from "react-router-dom";

import { useText } from "@/i18n/app";
import { audiobookText } from "@/i18n/en/app/audiobook";
import { useBook } from "@/lib/audiobook-queries";

export function BookCrumb({ id }: { id: string }) {
  const t = useText(audiobookText);
  const { data: book } = useBook(id);
  return (
    <>
      <span aria-hidden="true">/</span>
      <Link to="/audiobooks" className="hover:text-foreground whitespace-nowrap">
        {t.audiobooks}
      </Link>
      <span aria-hidden="true">/</span>
      <span className="text-foreground max-w-64 truncate font-medium">{book?.title ?? "…"}</span>
    </>
  );
}
