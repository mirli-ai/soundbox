/**
 * Singing voices, laid out like the music hub: a featured voice with its
 * cover and play, a shelf of every voice, and what they have sung lately.
 * A voice opens on its own page (singing-voice-page.tsx), like an artist; a
 * new one goes into the full-screen booth to be made.
 */

import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { getText, useText } from "@/i18n/app";
import { singingText } from "@/i18n/en/app/singing";
import { fmt } from "@/i18n/format";
import { SitePlayButton, SiteShelf, SiteShelfTile, SiteTrackList, SiteTrackRow } from "@/components/site/site-tracks";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorPanel, formatClock } from "@/components/voice-shared";
import type { Sound, Voice } from "@/lib/api";
import { formatDuration } from "@/lib/format";
import { useDock } from "@/lib/dock";
import { PanelRightOpenIcon, PlusIcon } from "@/lib/icons";
import { useSounds, useTrainedVoices } from "@/lib/queries";
import { SQUIRCLE_BOX } from "@/lib/squircle";
import { cn } from "@/lib/utils";
import { NewVoiceDialog } from "@/routes/singing-voices";
import { VoiceArt, demoSound, shortDate, usePlay, voiceCentre, voiceGenre } from "@/routes/singing-voice-page";

function subOf(v: Voice): string {
  const t = getText(singingText).index;
  if (v.trained?.status === "ready") return [voiceGenre(v), voiceCentre(v)].filter(Boolean).join(" · ") || t.ready;
  if (v.trained?.status === "training") return t.training;
  const s = (v.samples ?? []).reduce((n, x) => n + (x.duration_s ?? 0), 0);
  return s > 0 ? fmt(t.inBooth, { time: formatClock(Math.round(s)) }) : t.fresh;
}

export function SingingVoicesIndexPage() {
  const text = useText(singingText);
  const t = text.index;
  const voices = useTrainedVoices();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const list = useMemo(
    () =>
      [...(voices.data ?? [])].sort(
        (a, b) => Number(b.trained?.status === "ready") - Number(a.trained?.status === "ready") || a.name.localeCompare(b.name),
      ),
    [voices.data],
  );
  const ready = list.filter((v) => v.trained?.status === "ready");
  const featured = ready[0] ?? null;

  // What they have sung: every "<voice>: … (mix)" in the library, newest first.
  const sounds = useSounds({ limit: 200, offset: 0 }, true);
  const recent = useMemo(() => {
    const byName = new Map(ready.map((v) => [`${v.name}: `, v]));
    return (sounds.data?.items ?? [])
      .filter((s) => s.name.endsWith("(mix)"))
      .map((s) => ({ s, v: [...byName].find(([p]) => s.name.startsWith(p))?.[1] }))
      .filter((x): x is { s: (typeof x)["s"]; v: Voice } => Boolean(x.v))
      .slice(0, 8);
  }, [sounds.data, ready]);

  // `text`: a demo is named in the language of the moment.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const demos = useMemo(() => ready.map(demoSound), [ready, text]);
  const player = usePlay([...demos, ...recent.map((r) => r.s)]);
  const openDock = useDock((st) => st.open);
  const openDetails = (s: Sound) => openDock({ kind: "sound", id: s.id }, { seed: s });
  const pageOf = (v: Voice) => (v.trained?.status === "ready" ? `/voice/singing/${v.id}` : `/voice/singing/${v.id}/booth`);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-36">
      <section className="grid items-center gap-10 pt-8 md:grid-cols-[minmax(0,1fr)_16rem] lg:gap-16 lg:pt-12 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0">
          <h1 className="mt-3 max-w-xl text-4xl leading-none text-balance sm:text-6xl">{text.singingVoices}</h1>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Button size="lg" onClick={() => setCreating(true)}>
              <PlusIcon />
              {text.newVoice}
            </Button>
          </div>
        </div>
        {featured && (
          <div className="relative max-w-xs md:max-w-none">
            <Link to={pageOf(featured)} className={cn("bg-muted block aspect-square overflow-hidden", SQUIRCLE_BOX.hero)}>
              <VoiceArt voice={featured} letter="text-9xl" />
            </Link>
            <SitePlayButton
              playing={player.isPlaying(`demo-${featured.id}`)}
              onClick={() => player.toggle(demoSound(featured))}
              label={featured.name}
              size="icon-lg"
              className="absolute right-6 bottom-6"
            />
          </div>
        )}
      </section>

      {voices.isError && <ErrorPanel title={text.loadFailed} error={voices.error} />}

      <section aria-labelledby="voices" className="pt-14">
        <h2 id="voices" className="font-display mb-4 text-2xl leading-none font-extrabold uppercase">
          {t.voices}
        </h2>
        {voices.isLoading ? (
          <div className="flex gap-5">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className={cn("size-44", SQUIRCLE_BOX.cover)} />
            ))}
          </div>
        ) : (
          <SiteShelf>
            {list.map((v) => (
              <SiteShelfTile
                key={v.id}
                name={v.name}
                sub={subOf(v)}
                to={pageOf(v)}
                art={<VoiceArt voice={v} letter="text-7xl" />}
                overlay={
                  v.trained?.status === "ready" ? (
                    <SitePlayButton
                      playing={player.isPlaying(`demo-${v.id}`)}
                      onClick={() => player.toggle(demoSound(v))}
                      label={v.name}
                    />
                  ) : undefined
                }
              />
            ))}
            <li className="grid min-w-0 content-start gap-2">
              <button
                type="button"
                onClick={() => setCreating(true)}
                className={cn(
                  "border-border text-muted-foreground hover:text-foreground hover:border-foreground/40 flex aspect-square flex-col items-center justify-center gap-2 border border-dashed transition-colors",
                  SQUIRCLE_BOX.cover,
                )}
              >
                <PlusIcon className="size-6" />
                <span className="text-sm font-medium">{t.newVoice}</span>
              </button>
            </li>
          </SiteShelf>
        )}
      </section>

      {recent.length > 0 && (
        <section aria-labelledby="recent" className="pt-14">
          <h2 id="recent" className="font-display text-2xl leading-none font-extrabold uppercase">
            {t.recentlySung}
          </h2>
          <SiteTrackList className="mt-4">
            {recent.map(({ s, v }) => (
              <SiteTrackRow
                key={s.id}
                tile={
                  <span className={cn("bg-muted block size-full overflow-hidden", SQUIRCLE_BOX.row)}>
                    <VoiceArt voice={v} letter="text-3xl" />
                  </span>
                }
                title={s.name.slice(v.name.length + 2).replace(/ \(mix\)$/, "…")}
                href={`/voice/singing/${v.id}`}
                log={`${v.name} · ${shortDate(s.created_at)}`}
                model="ACE-Step + RVC"
                length={formatDuration(s.duration_s)}
                isCurrent={player.isCurrent(s.id)}
                playing={player.isPlaying(s.id)}
                onPlay={() => player.toggle(s)}
                actions={
                  <Button variant="ghost" size="icon-sm" aria-label={fmt(text.detailsFor, { name: s.name })} title={text.details} onClick={() => openDetails(s)}>
                    <PanelRightOpenIcon />
                  </Button>
                }
              />
            ))}
          </SiteTrackList>
        </section>
      )}

      <NewVoiceDialog
        open={creating}
        onOpenChange={setCreating}
        onCreated={(voice) => {
          setCreating(false);
          void navigate(`/voice/singing/${voice.id}/booth`);
        }}
      />
    </div>
  );
}
