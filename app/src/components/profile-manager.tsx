/**
 * Create, rename and delete profiles.
 *
 * Its own module because two things open it — the header chip's menu and the
 * command palette — and a dialog that lives inside one of its openers can only
 * ever be opened by that one.
 *
 * See `profile-switcher.tsx` for what a profile is.
 */

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "@/lib/icons";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCan, useCreateProfile, useDeleteProfile, useRenameProfile } from "@/lib/queries";
import type { Profile } from "@/lib/api";
import { useText } from "@/i18n/app";
import { fmt } from "@/i18n/format";
import { shellText } from "@/i18n/en/app/shell";

/** Kept out of the dropdown itself — a menu that switches profile on click
 *  is not a place to also put a delete button. */
export function ProfileManagerDialog({
  open,
  onOpenChange,
  profiles,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profiles: Profile[];
}) {
  const t = useText(shellText);
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const create = useCreateProfile();
  const can = useCan();
  const rename = useRenameProfile();
  const remove = useDeleteProfile();

  const submitNew = (): void => {
    const trimmed = name.trim();
    if (!trimmed) return;
    create.mutate(trimmed, { onSuccess: () => setName("") });
  };

  const submitRename = (id: string): void => {
    const trimmed = draft.trim();
    setEditing(null);
    if (!trimmed) return;
    rename.mutate({ id, name: trimmed });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t.profiles.title}</DialogTitle>
          <DialogDescription>
            {t.profiles.description}
          </DialogDescription>
        </DialogHeader>

        <ul className="divide-border divide-y rounded-md border">
          {profiles.map((profile) => (
            <li key={profile.id} className="flex items-center gap-2 px-3 py-2">
              {editing === profile.id ? (
                <Input
                  autoFocus
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onBlur={() => submitRename(profile.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") submitRename(profile.id);
                    if (e.key === "Escape") setEditing(null);
                  }}
                  className="h-8"
                  aria-label={t.profiles.nameLabel}
                />
              ) : (
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium">{profile.name}</span>
                    {profile.active && (
                      <span className="label-caps text-muted-foreground border-border rounded border px-1.5 py-0.5">
                        {t.profiles.open}
                      </span>
                    )}
                  </div>
                  {/* The folder is the profile, so it is worth showing: it is
                      what you back up, and what you point a second tool at. */}
                  {can.filesystem && (
                    <div className="text-muted-foreground truncate font-mono text-[11px]">
                      {profile.data_dir}
                    </div>
                  )}
                </div>
              )}
              <Button
                variant="ghost"
                size="icon"
                aria-label={fmt(t.profiles.rename, { name: profile.name })}
                onClick={() => {
                  setEditing(profile.id);
                  setDraft(profile.name);
                }}
              >
                <Pencil className="size-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={fmt(t.profiles.delete, { name: profile.name })}
                // The default profile is the data directory itself, and the
                // open one has a live database attached. Both are refused
                // server-side too; this only saves the round trip.
                disabled={profile.id === "default" || profile.active}
                // Each profile is a folder on the server: removing one is the
                // server's to allow.
                hidden={!can.filesystem}
                onClick={() => {
                  const alsoData = window.confirm(
                    fmt(t.profiles.confirmDelete, { name: profile.name, folder: profile.data_dir }),
                  );
                  remove.mutate({ id: profile.id, deleteData: alsoData });
                }}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </li>
          ))}
        </ul>

        {can.filesystem && (
          <DialogFooter className="sm:justify-start">
            <div className="flex w-full items-end gap-2">
              <div className="flex-1 space-y-1.5">
                <Label htmlFor="new-profile">{t.profiles.newLabel}</Label>
                <Input
                  id="new-profile"
                  value={name}
                  placeholder={t.profiles.namePlaceholder}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") submitNew();
                  }}
                />
              </div>
              <Button onClick={submitNew} disabled={!name.trim() || create.isPending}>
                <Plus className="size-4" />
                {t.profiles.create}
              </Button>
            </div>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
