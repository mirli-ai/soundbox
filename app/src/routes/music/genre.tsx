/**
 * `/music/genre/:slug`: one genre family, a short intro and its tracks.
 *
 * These are the pages meant to be found by search ("AI pop music", "AI game
 * music"), so each has its own title, description and intro, written per
 * family in content/music/families.ts. Only families with enough members are
 * prerendered; an unknown or unpublished slug goes back to /music.
 */

import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowRightIcon } from "@/lib/icons";

import { Button } from "@/components/ui/button";
import { MarketingLink } from "@/components/marketing-link";
import { SeoHead, breadcrumbJsonLd } from "@/components/seo-head";
import { useSiteAudio } from "@/components/site/site-tracks";
import { familyBySlug } from "@/content/music/families";
import { creatorHref } from "@/lib/marketing-links";
import {
  AlbumStack,
  MUSIC_PROMPTING_HREF,
  MusicFrame,
  MusicItemList,
  PlayButton,
  Section,
  familyItems,
  publishedFamilies,
  useMusicItems,
} from "./shared";

export function MusicGenrePage() {
  const { slug } = useParams();
  const family = familyBySlug(slug);
  const published = publishedFamilies();
  const items = useMusicItems();
  const members = family ? familyItems(family, items) : [];
  const player = useSiteAudio(members);

  if (!family || !published.some((f) => f.slug === family.slug)) return <Navigate to="/music" replace />;

  const models = [...new Set(members.map((m) => m.modelLabel))];
  const others = published.filter((f) => f.slug !== family.slug);

  return (
    <MusicFrame player={player} items={members}>
      <SeoHead
        title={family.metaTitle}
        description={family.metaDescription}
        path={`/music/genre/${family.slug}`}
        jsonLd={[
          breadcrumbJsonLd([
            { name: "Music", path: "/music" },
            { name: family.name, path: `/music/genre/${family.slug}` },
          ]),
          {
            "@context": "https://schema.org",
            "@type": "MusicPlaylist",
            name: family.heading,
            numTracks: members.length,
            track: members.map((m) => ({
              "@type": "MusicRecording",
              name: m.title,
              genre: m.genre,
            })),
          },
        ]}
      />

      <header className="record-catalog">
        <div className="min-w-0">
        <p className="label-caps text-muted-foreground">
          {members.length} tracks · {models.length === 1 ? models[0] : `${models.length} models`}
        </p>
        <h1 className="mt-3 text-4xl leading-none text-balance sm:text-5xl">{family.heading}</h1>
        <p className="text-muted-foreground mt-4 max-w-2xl text-base leading-relaxed sm:text-lg">{family.intro}</p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          {members[0] && <PlayButton id={player.current?.id ?? members[0].id} title={player.current?.title ?? members[0].title} />}
          <Button asChild>
            <MarketingLink href={creatorHref("music", members[0]?.prompt, members[0]?.lyrics)}>Generate your own</MarketingLink>
          </Button>
          <Button variant="ghost" asChild>
            <Link to={MUSIC_PROMPTING_HREF}>How to prompt</Link>
          </Button>
        </div>
        </div>
        <AlbumStack items={members} />
      </header>

      <div className="mt-10">
        <MusicItemList items={members} />
      </div>

      <Section id="more-genres" title="More genres">
        <ul className="grid gap-2 sm:grid-cols-2">
          {[...others.map((f) => ({ to: `/music/genre/${f.slug}`, label: f.name })), { to: "/music/library", label: "The whole library" }].map(
            (link) => (
              <li key={link.to}>
                <Link
                  to={link.to}
                  className="bg-card hover:bg-accent group flex items-center justify-between gap-2 rounded-md px-4 py-3 text-sm transition-colors"
                >
                  <span className="underline-offset-4 group-hover:underline">{link.label}</span>
                  <ArrowRightIcon className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
                </Link>
              </li>
            ),
          )}
        </ul>
      </Section>
    </MusicFrame>
  );
}
