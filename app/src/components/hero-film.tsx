/**
 * "Just ask Claude", the film the homepage opens on: a Claude chat installs
 * the Mirli plugin and builds a scene. The file is the one on /press.
 *
 * It starts muted and loops, with the browser's own controls for the sound.
 * The poster is the film's first frame, not the press page's poster, so
 * nothing jumps when playback takes over from it.
 */

import { useEffect, useRef } from "react";

import { useMessages } from "@/i18n/context";
import { assetUrl } from "@/lib/asset-url";

export function HeroFilm() {
  const ref = useRef<HTMLVideoElement>(null);
  const title = useMessages().press.films.items.claude.title;

  useEffect(() => {
    const video = ref.current;
    if (!video) return;

    // Reduced motion: hold on the first frame, with the controls to start it.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      video.autoplay = false;
      video.pause();
      video.currentTime = 0;
    }

    // Anything else that starts playing (the hero cards) takes the sound.
    // Media events don't bubble, so this listens on the way down.
    const onPlay = (event: Event) => {
      if (event.target !== video) video.muted = true;
    };
    document.addEventListener("play", onPlay, true);
    return () => document.removeEventListener("play", onPlay, true);
  }, []);

  return (
    <div className="relative z-10 px-4 pt-4 sm:pt-6">
      {/* Stacked above the hero, whose background glow reaches up this far.
          Sized by the window's height as well as its width, so the whole film
          and the start of the headline fit on the first screen. */}
      <video
        ref={ref}
        autoPlay
        muted
        loop
        controls
        playsInline
        poster={assetUrl("/media/posters/claude-first-frame.jpg")}
        aria-label={title}
        className="border-border bg-dusk mx-auto block aspect-video w-full object-cover max-w-[max(20rem,calc(56svh*16/9))] rounded-md border"
      >
        <source src={assetUrl("/media/mirli-claude.mp4")} type="video/mp4" />
      </video>
    </div>
  );
}
