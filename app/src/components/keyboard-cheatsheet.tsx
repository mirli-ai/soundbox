/**
 * The keyboard cheatsheet: `?` anywhere outside a text field. One dialog,
 * grouped by where the keys work, so the studio's panel chords are listed
 * next to the app-wide ones instead of being discoverable only by reading
 * the Panels menu.
 *
 * The list is hand-kept. The bindings themselves live where they are
 * handled (`app-command-palette`, `ui/sidebar`, `use-generate-session`,
 * `routes/studio`, `story-timeline`); this is the one place they are all
 * written down for a person.
 */

import { useEffect } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Keys } from "@/components/ui/kbd";
import { useText } from "@/i18n/app";
import { rich } from "@/i18n/format";
import { shellText } from "@/i18n/en/app/shell";

type Words = (typeof shellText)["en"]["shortcuts"];

interface Shortcut {
  keys: string[];
  does: string;
}

const groups = (t: Words): { title: string; where?: string; items: Shortcut[] }[] => [
  {
    title: t.everywhere.title,
    items: [
      { keys: ["mod", "K"], does: t.everywhere.palette },
      { keys: ["mod", "B"], does: t.everywhere.sidebar },
      { keys: ["?"], does: t.everywhere.sheet },
      { keys: ["Esc"], does: t.everywhere.close },
    ],
  },
  {
    title: t.composer.title,
    where: t.composer.where,
    items: [{ keys: ["mod", "Enter"], does: t.composer.generate }],
  },
  {
    title: t.studio.title,
    where: t.studio.where,
    items: [
      { keys: ["Space"], does: t.studio.play },
      { keys: ["mod", "K"], does: t.studio.palette },
      { keys: ["mod", "T"], does: t.studio.chat },
      { keys: ["mod", "R"], does: t.studio.script },
      { keys: ["mod", "P"], does: t.studio.prompt },
      { keys: ["mod", "B"], does: t.studio.library },
      { keys: ["mod", "I"], does: t.studio.history },
      { keys: ["mod", "E"], does: t.studio.sample },
      { keys: ["mod", "F"], does: t.studio.devices },
      { keys: ["mod", "N"], does: t.studio.midi },
      { keys: ["mod", "O"], does: t.studio.pianoRoll },
      { keys: ["mod", "G"], does: t.studio.logs },
      { keys: ["mod", "L"], does: t.studio.timeline },
      { keys: ["mod", "U"], does: t.studio.video },
      { keys: ["Shift", "M"], does: t.studio.marker },
      { keys: ["Alt", t.drag], does: t.studio.noSnap },
    ],
  },
];

/** True when the key press happened somewhere typing is expected, so a `?`
 *  in a prompt stays a `?`. */
function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

export function KeyboardCheatsheet({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useText(shellText).shortcuts;
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      // `key` is "?" on most layouts; `code` catches the ones where Shift
      // and the slash key do not report it that way.
      const isQuestion = event.key === "?" || (event.code === "Slash" && event.shiftKey);
      if (!isQuestion || event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTypingTarget(event.target)) return;
      event.preventDefault();
      onOpenChange(!open);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t.title}</DialogTitle>
          <DialogDescription>
            {rich(t.hint, { key: (key) => <Keys keys={[key]} /> })}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-5">
          {groups(t).map((group) => (
            <section key={group.title}>
              <h3 className="text-foreground text-xs font-semibold tracking-tight">
                {group.title}
                {group.where && (
                  <span className="text-muted-foreground ml-1.5 font-normal">{group.where}</span>
                )}
              </h3>
              <dl className="mt-2 grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-1.5">
                {group.items.map((item) => (
                  <div key={item.does} className="contents">
                    <dt className="justify-self-end">
                      <Keys keys={item.keys} />
                    </dt>
                    <dd className="text-muted-foreground text-sm">{item.does}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
