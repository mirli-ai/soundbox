/** Names the browser tab, the window list and the screen reader's first words
 *  after the page. Render once, in the app shell. Mirli Web has its own shell
 *  and keeps the title in its index.html. */

import { useLocation } from "react-router-dom";

import { TITLES } from "@/components/app-header";
import { useDocumentTitle } from "@/hooks/use-document-title";
import { useText } from "@/i18n/app";
import { shellText } from "@/i18n/en/app/shell";
import { useBook } from "@/lib/audiobook-queries";
import { useListenManifest } from "@/lib/listen-queries";
import { useSound, useTrainedVoices } from "@/lib/queries";
import { useVariationSet } from "@/lib/variation-sets";

export function PageTitle() {
  const { pathname } = useLocation();
  const pages = usePages();
  const [, section, id, more] = pathname.split("/");
  if (section === "sounds" && id) return <SoundTitle id={id} />;
  if (section === "library" && id === "sets" && more) return <VariationSetTitle id={more} />;
  if (section === "audiobooks" && id && !more) return <BookTitle id={id} />;
  if (section === "listen" && id && id !== "explore") return <ListenTitle id={id} />;
  if (section === "voice" && id === "singing" && more) return <SingingVoiceTitle id={more} />;
  if (section === "studio" && more) {
    return <Title name={id === "script" ? pages.scriptBuilder : id === "music" ? pages.musicBuilder : pages.studio} />;
  }
  return <Title name={TITLES[pathname] ? pages[TITLES[pathname]] : section === "calls" ? pages.calls : section === "dubs" ? pages.dubs : "Mirli"} />;
}

const usePages = () => useText(shellText).pages;

function Title({ name }: { name: string }) {
  useDocumentTitle(name);
  return null;
}

// Each shows the page it drills in from until its own name has loaded, rather
// than the title of wherever you came from.

function SoundTitle({ id }: { id: string }) {
  const pages = usePages();
  return <Title name={useSound(id).data?.name || pages.library} />;
}

function VariationSetTitle({ id }: { id: string }) {
  const pages = usePages();
  return <Title name={useVariationSet(id).data?.name || pages.variationSets} />;
}

function BookTitle({ id }: { id: string }) {
  const pages = usePages();
  return <Title name={useBook(id).data?.title || pages.audiobooks} />;
}

function ListenTitle({ id }: { id: string }) {
  const pages = usePages();
  return <Title name={useListenManifest(id).data?.book.title || pages.listen} />;
}

function SingingVoiceTitle({ id }: { id: string }) {
  const pages = usePages();
  return <Title name={useTrainedVoices().data?.find((v) => v.id === id)?.name || pages.singingVoices} />;
}
