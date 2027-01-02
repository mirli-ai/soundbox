import { Link } from "react-router-dom";
import { SeoHead, breadcrumbJsonLd, faqJsonLd } from "@/components/seo-head";
import { Button } from "@/components/ui/button";
import { ScissorsIcon } from "@/lib/icons";
import { webAppHref } from "@/lib/marketing-links";

const questions = [
  { question: "Can I isolate vocals?", answer: "A lead vocal often sits in the center. You may also hear kick, snare, bass and other centered instruments. Reverb and doubled vocals can remain in the sides." },
  { question: "What files can I split?", answer: "Choose a stereo WAV, MP3 or another audio format your browser can decode, up to 10 minutes and 150 MB. Mono tracks have no stereo differences to separate." },
  { question: "Where do the stems go?", answer: "Mirli processes your audio locally and saves both stems in this browser’s library. Play them or export each as a 44.1 kHz stereo WAV. Clearing site data removes saved stems." },
];

export function StemSplitterPage() {
  return <main className="mx-auto max-w-3xl px-5 py-14 md:py-20">
    <SeoHead title="Free Stereo Stem Splitter Online | Mirli" path="/stem-splitter"
      description="Split a stereo song into center and side tracks in your browser. Play both stems and export WAV files for free. No account, audio upload or model download."
      jsonLd={[breadcrumbJsonLd([{ name: "Stem splitter", path: "/stem-splitter" }]), faqJsonLd(questions)]} />
    <h1 className="font-display text-5xl leading-none uppercase sm:text-7xl">Free stereo stem splitter</h1>
    <p className="text-muted-foreground mt-5 text-lg">Split a song into two tracks in your browser. Keep the centered sounds on one and the wider mix on the other. No account or audio upload.</p>
    <div className="mt-7 flex flex-wrap items-center gap-4">
      <Button asChild size="lg"><a href={webAppHref("/stem-splitter")}><ScissorsIcon />Open stem splitter</a></Button>
      <Link to="/music/library" className="text-sm underline underline-offset-4">Browse music</Link>
    </div>
    <h2 className="mt-14 mb-3 text-xl font-semibold">How to split a stereo track</h2>
    <ol className="text-muted-foreground list-inside list-decimal space-y-2">
      <li>Open the splitter and choose a stereo file from your device.</li>
      <li>Select Split track. Mirli compares the left and right channels at each frequency.</li>
      <li>Listen to Center and Sides, then save each WAV from its menu.</li>
    </ol>
    <dl className="mt-10 divide-y border-y">
      {questions.map(q => <div key={q.question} className="py-5">
        <dt className="font-semibold">{q.question}</dt>
        <dd className="text-muted-foreground mt-2">{q.answer}</dd>
      </div>)}
    </dl>
  </main>;
}
