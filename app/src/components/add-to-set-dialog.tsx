/** Put sounds in a variation set: pick one, or name a new one. */

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { RichPicker } from "@/components/rich-picker";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { count, useText } from "@/i18n/app";
import { libraryText } from "@/i18n/en/app/library";
import { sharedText } from "@/i18n/en/app/shared";
import { fmt } from "@/i18n/format";
import type { Sound } from "@/lib/api";
import { useAddToSet, useVariationSets } from "@/lib/variation-sets";

const NEW = "new";
/** As the server has it. */
const MAX_NAME = 120;

export function AddToSetDialog({ sounds, onClose, onDone }: { sounds: Sound[]; onClose: () => void; onDone?: () => void }) {
  const t = useText(libraryText).sets;
  const shared = useText(sharedText);
  const navigate = useNavigate();
  const { data: sets } = useVariationSets();
  const add = useAddToSet();
  const [target, setTarget] = useState(NEW);
  const [name, setName] = useState(() => (sounds[0]?.name ?? "").slice(0, MAX_NAME));

  const save = () =>
    add.mutate(
      { to: target === NEW ? { name: name.trim() } : { id: target }, soundIds: sounds.map((s) => s.id) },
      {
        onSuccess: (set) => {
          toast.success(fmt(t.addedTo, { name: set.name }), {
            action: { label: t.open, onClick: () => navigate(`/library/sets/${set.id}`) },
          });
          onDone?.();
          onClose();
        },
      },
    );

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="grid-cols-[minmax(0,1fr)] sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t.addToSet}</DialogTitle>
          <DialogDescription className="truncate pr-6">
            {sounds.length === 1 ? sounds[0]!.name : count(shared.sounds, sounds.length)}
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          {(sets ?? []).length > 0 && (
            <RichPicker
              groups={[{ items: [{ id: NEW, name: t.newSet, count: null as number | null }] }, { label: t.title, items: sets!.map((s) => ({ id: s.id, name: s.name, count: s.sound_ids.length })) }]}
              value={target}
              onChange={setTarget}
              keyOf={(s) => s.id}
              textOf={(s) => s.name}
              renderItem={(s) => (
                <span className="flex min-w-0 items-baseline gap-2 text-sm">
                  <span className="truncate">{s.name}</span>
                  {s.count !== null && <span className="readout text-muted-foreground">{count(shared.sounds, s.count)}</span>}
                </span>
              )}
              placeholder={t.set}
              ariaLabel={t.set}
            />
          )}
          {target === NEW && (
            <Input autoFocus aria-label={t.setName} placeholder={t.setName} maxLength={MAX_NAME} value={name} onChange={(e) => setName(e.target.value)} />
          )}
          <DialogFooter>
            <Button type="submit" disabled={add.isPending || (target === NEW && !name.trim())}>
              {t.add}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
