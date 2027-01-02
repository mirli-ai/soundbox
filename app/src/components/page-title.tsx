/** Names the browser tab, the window list and the screen reader's first words
 *  after the page. Render once, in the app shell. Mirli Web has its own shell
 *  and keeps the title in its index.html. */

import { useLocation } from "react-router-dom";

import { TITLES } from "@/components/app-header";
import { useDocumentTitle } from "@/hooks/use-document-title";
import { useBook } from "@/lib/audiobook-queries";
import { useListenManifest } from "@/lib/listen-queries";
import { useSound, useTrainedVoices } from "@/lib/queries";

export function PageTitle() {
  const { pathname } = useLocation();
  const [, section, id, more] = pathname.split("/");
  if (section === "sounds" && id) return <SoundTitle id={id} />;
  if (section === "audiobooks" && id && !more) return <BookTitle id={id} />;
  if (section === "listen" && id && id !== "explore") return <ListenTitle id={id} />;
  if (section === "voice" && id === "singing" && more) return <SingingVoiceTitle id={more} />;
  if (section === "studio" && more) {
    return <Title name={id === "script" ? "Script Builder" : id === "music" ? "Music Builder" : "Studio"} />;
  }
  return <Title name={TITLES[pathname] ?? (section === "calls" ? "Calls" : "Mirli")} />;
}

function Title({ name }: { name: string }) {
  useDocumentTitle(name);
  return null;
}

// Each shows the page it drills in from until its own name has loaded, rather
// than the title of wherever you came from.

function SoundTitle({ id }: { id: string }) {
  return <Title name={useSound(id).data?.name || "Library"} />;
}

function BookTitle({ id }: { id: string }) {
  return <Title name={useBook(id).data?.title || "Audiobooks"} />;
}

function ListenTitle({ id }: { id: string }) {
  return <Title name={useListenManifest(id).data?.book.title || "Listen"} />;
}

function SingingVoiceTitle({ id }: { id: string }) {
  return <Title name={useTrainedVoices().data?.find((v) => v.id === id)?.name || "Singing Voices"} />;
}
