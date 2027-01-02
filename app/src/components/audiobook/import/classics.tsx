/**
 * The bundled public-domain library: short stories, children's stories,
 * novellas and poems to start a book from. Picking one opens it in the import
 * review, like any manuscript. The texts come from Standard Ebooks and
 * Project Gutenberg editions and ship
 * with Mirli, so this works offline.
 */

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ExternalLinkIcon, Loader2Icon, SearchIcon } from "@/lib/icons";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { count, getText, useText } from "@/i18n/app";
import { audiobookFilesText } from "@/i18n/en/app/audiobook-files";
import { fmt, rich } from "@/i18n/format";
import { errorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";

import { importApi, type ClassicSummary } from "./api";

type Form = ClassicSummary["form"] | "all";

const FORMS: Form[] = ["all", "story", "children", "novella", "poem"];

function length(w: ClassicSummary): string {
  const t = getText(audiobookFilesText).import.classics;
  const m = w.minutes;
  const time = m < 60 ? fmt(t.aboutMinutes, { minutes: m }) : fmt(t.aboutHours, { hours: Math.floor(m / 60), minutes: m % 60 });
  return w.chapters > 1 ? `${time} · ${count(t.chapters, w.chapters)}` : time;
}

function SourceLink({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="hover:text-foreground inline-flex items-center gap-0.5 underline">
      {children}
      <ExternalLinkIcon className="size-3" />
    </a>
  );
}

export function ClassicsLibrary({ busy, picking, onPick }: { busy: boolean; picking: string | null; onPick: (id: string) => void }) {
  const t = useText(audiobookFilesText).import.classics;
  const library = useQuery({ queryKey: ["audiobooks", "classics"], queryFn: () => importApi.listClassics(), staleTime: Infinity });
  const [form, setForm] = useState<Form>("all");
  const [search, setSearch] = useState("");

  const works = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (library.data?.works ?? []).filter((w) => {
      if (form !== "all" && w.form !== form) return false;
      if (!q) return true;
      return [w.title, w.author, w.translator ?? "", w.description, ...w.genres].some((s) => s.toLowerCase().includes(q));
    });
  }, [library.data, form, search]);

  if (library.isError) {
    return (
      <p role="alert" className="text-destructive text-sm">
        {fmt(t.loadFailed, { error: errorMessage(library.error) })}
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-muted-foreground text-sm">
        {t.about}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Tabs value={form} onValueChange={(v) => setForm(v as Form)}>
          <TabsList className="h-auto flex-wrap">
            {FORMS.map((f) => (
              <TabsTrigger key={f} value={f}>
                {t.forms[f]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="relative ml-auto w-full sm:w-56">
          <SearchIcon className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
          <Input
            className="pl-8"
            value={search}
            aria-label={t.search}
            placeholder={t.searchPlaceholder}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {library.isLoading ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-lg" />
          ))}
        </div>
      ) : works.length === 0 ? (
        <p className="text-muted-foreground py-8 text-center text-sm">{t.noMatches}</p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2" aria-label={t.list}>
          {works.map((w) => (
            <li key={w.id}>
              <button
                type="button"
                disabled={busy}
                onClick={() => onPick(w.id)}
                className={cn(
                  "hover:bg-muted/50 focus-visible:ring-ring flex h-full w-full flex-col gap-1 rounded-lg border p-3 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:opacity-60",
                  picking === w.id && "border-primary",
                )}
              >
                <span className="flex items-start justify-between gap-2">
                  <span className="font-heading leading-tight font-semibold">{w.title}</span>
                  {picking === w.id && <Loader2Icon className="text-muted-foreground size-4 shrink-0 animate-spin" />}
                </span>
                <span className="text-muted-foreground text-xs">
                  {w.translator
                    ? fmt(t.byTranslated, { author: w.author, translator: w.translator, year: w.year })
                    : fmt(t.by, { author: w.author, year: w.year })}
                </span>
                <span className="text-foreground/80 line-clamp-2 text-sm">{w.description}</span>
                <span className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
                  <Badge variant="secondary">{t.form[w.form]}</Badge>
                  <span className="text-muted-foreground text-xs">{length(w)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {library.data && (
        <p className="text-muted-foreground text-xs">
          {library.data.rights}{" "}
          {rich(t.sources, {
            standard: (name) => <SourceLink href="https://standardebooks.org">{name}</SourceLink>,
            gutenberg: (name) => <SourceLink href="https://www.gutenberg.org">{name}</SourceLink>,
          })}
        </p>
      )}
    </div>
  );
}
