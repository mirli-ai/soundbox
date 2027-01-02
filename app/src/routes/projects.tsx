/** Projects — every project, as a list, with the sidebar's create/delete moved in here too. */

import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FolderIcon, FolderPlusIcon, Trash2Icon } from "@/lib/icons";

import { count, getText, useText } from "@/i18n/app";
import { libraryText } from "@/i18n/en/app/library";
import { sharedText } from "@/i18n/en/app/shared";
import { fmt } from "@/i18n/format";

import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ShelfTile } from "@/components/library-shelves";

import { SearchInput } from "@/components/search-input";
import { useCan, useCreateProject, useDeleteProject, useProjects } from "@/lib/queries";
import type { Project } from "@/lib/api";

export function ProjectsPage() {
  const t = useText(libraryText).projects;
  const shared = useText(sharedText);
  const navigate = useNavigate();
  const { data: projects, isLoading, isError, error } = useProjects();
  const createProject = useCreateProject();
  const deleteProject = useDeleteProject();

  const [creating, setCreating] = useState(false);
  const newButton = useRef<HTMLButtonElement>(null);
  const [draftName, setDraftName] = useState("");
  const [query, setQuery] = useState("");

  // Client-side: the whole list is already here (there is no paged projects
  // endpoint), so a round trip per keystroke would buy nothing.
  const needle = query.trim().toLowerCase();
  const builtIn = useCan().browser_only;
  const showMirli = builtIn && "mirli".includes(needle);
  const total = (projects?.length ?? 0) + Number(Boolean(builtIn));
  const shown = needle
    ? (projects ?? []).filter((p) => p.name.toLowerCase().includes(needle))
    : (projects ?? []);

  const commitCreate = () => {
    const name = draftName.trim();
    setCreating(false);
    setDraftName("");
    if (!name) return;
    createProject.mutate(name);
  };

  /** The name field goes away on Enter and Escape; the focus goes back to the
   *  button. After the field is gone, or its blur would commit the name. */
  const refocus = () => requestAnimationFrame(() => newButton.current?.focus());

  const open = (project: Project) => navigate(`/library?project=${encodeURIComponent(project.id)}`);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">{t.title}</h1>
          <p className="text-muted-foreground text-sm">
            {projects ? count(t.total, total) : " "}
          </p>
        </div>
        <Button ref={newButton} onClick={() => setCreating(true)}>
          <FolderPlusIcon />
          {t.newProject}
        </Button>
      </div>

      {/* Only once there are enough to be worth filtering — a search box over
          three projects is chrome. */}
      {total > 5 && (
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder={t.searchPlaceholder}
          className="max-w-sm"
        />
      )}

      {creating && (
        <Input
          autoFocus
          value={draftName}
          placeholder={t.namePlaceholder}
          aria-label={t.newName}
          className="max-w-sm"
          onChange={(e) => setDraftName(e.target.value)}
          onBlur={commitCreate}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              commitCreate();
              refocus();
            }
            if (e.key === "Escape") {
              setDraftName("");
              setCreating(false);
              refocus();
            }
          }}
        />
      )}

      {isLoading ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-4">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="aspect-square w-full rounded-md" />
          ))}
        </div>
      ) : isError ? (
        <EmptyState tone="error" title={t.loadFailed}>
          {error instanceof Error ? error.message : shared.unknownError}
        </EmptyState>
      ) : !shown.length && !showMirli ? (
        <EmptyState
          icon={FolderIcon}
          title={needle ? t.noMatches : t.empty}
        >
          {needle
            ? t.noMatchesHint
            : t.emptyHint}
        </EmptyState>
      ) : (
        /* The same square tiles as the Library and Dashboard shelves, laid
           out as a wrapping grid: a project reads as a collection to open,
           not a folder row. Delete shows on hover, as before. */
        <div className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-4">
          {showMirli && <ShelfTile name="Mirli" count="catalogue" to="/projects/mirli" />}
          {shown.map((p, i) => (
            <div
              key={p.id}
              className="group animate-in fade-in-0 slide-in-from-bottom-1 relative duration-300 fill-mode-both"
              style={{ animationDelay: `${Math.min(i, 8) * 30}ms` }}
            >
              <ShelfTile name={p.name} count={p.sound_count} onClick={() => open(p)} />
              <Button
                variant="secondary"
                size="icon-sm"
                aria-label={fmt(t.delete, { name: p.name })}
                className="absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 no-hover:opacity-100"
                onClick={() => deleteProject(p, { description: unfiledNote(p.sound_count) })}
              >
                <Trash2Icon />
              </Button>
            </div>
          ))}
        </div>
      )}

    </div>
  );
}

function unfiledNote(n: number): string | undefined {
  if (n === 0) return undefined;
  return count(getText(libraryText).projects.unfiled, n);
}
