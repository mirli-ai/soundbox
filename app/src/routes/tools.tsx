/**
 * Tools: every self-contained thing Mirli does, on one page.
 *
 * Shaped after Comfy's Apps page (https://comfy.org/apps, and in Comfy Desktop
 * https://docs.comfy.org/installation/desktop/usage/apps): a title and a dense
 * grid of cards, each a picture with the tag on it, then the name and a short
 * description underneath on the card's own surface. No categories or filters.
 * A card opens its tool in place, inside the shell, and the open tool keeps a
 * way back ("All apps" there, the Tools crumb here: see app-header.tsx).
 * Search, with its "Nothing matches" and "Clear search", is the Desktop
 * version's; the website has none.
 *
 * Ours, not theirs: the pictures are one set in the site's dusk style
 * (scripts/gen-tool-covers.py), and there is no Explore wall of results under
 * the grid. The list itself is lib/tools.ts.
 */

import { useState } from "react";
import { Link } from "react-router-dom";

import { EmptyState } from "@/components/empty-state";
import { SearchInput } from "@/components/search-input";
import { Button } from "@/components/ui/button";
import { searchTools, type Tool } from "@/lib/tools";
import { useText } from "@/i18n/app";
import { sharedText } from "@/i18n/en/app/shared";
import { shellText } from "@/i18n/en/app/shell";

function ToolCard({ tool }: { tool: Tool }) {
  const t = useText(shellText).tools;
  const { name, blurb } = t.items[tool.id];
  return (
    <li className="min-w-0">
      <Link
        to={tool.to}
        state={{ fromTools: true }}
        data-testid={`tool-${tool.id}`}
        className="bg-card ring-border hover:ring-border-strong focus-visible:ring-ring/50 flex h-full flex-col overflow-hidden rounded-md ring-1 outline-none ring-inset transition-shadow duration-(--duration-fast) focus-visible:ring-3"
      >
        <span className="relative block aspect-16/10">
          {/* Decorative: the name is right under it. */}
          <img src={tool.image} alt="" className="absolute inset-0 size-full object-cover" />
          {/* The picture is dark in both themes, so what sits on it is paper. */}
          {tool.beta && (
            <span className="font-log absolute top-2 left-2 rounded-sm bg-black/50 px-1.5 py-0.5 text-2xs tracking-wide text-[#f1ece0] uppercase">
              {t.beta}
            </span>
          )}
        </span>
        <span className="grid gap-1 p-3">
          <span className="text-sm font-semibold">{name}</span>
          <span className="text-muted-foreground text-xs">{blurb}</span>
        </span>
      </Link>
    </li>
  );
}

export function ToolsPage() {
  const t = useText(shellText);
  const shared = useText(sharedText);
  const [search, setSearch] = useState("");
  const tools = searchTools(search);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-4xl leading-none font-extrabold tracking-[0.01em] uppercase">
          {t.pages.tools}
        </h1>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder={t.tools.search}
          className="w-full flex-none sm:w-60"
        />
      </div>

      {tools.length > 0 ? (
        <ul aria-label={t.pages.tools} className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(13rem,1fr))]">
          {tools.map((tool) => (
            <ToolCard key={tool.id} tool={tool} />
          ))}
        </ul>
      ) : (
        <EmptyState
          title={shared.nothingMatches}
          action={
            <Button size="sm" variant="outline" onClick={() => setSearch("")}>
              {shared.clearSearch}
            </Button>
          }
        />
      )}
    </div>
  );
}
