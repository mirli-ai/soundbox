import { ArrowUpRightIcon } from "lucide-react";
import { Link } from "react-router-dom";

import type { ComposerBlocker } from "@/lib/composer-blocker";
import { cn } from "@/lib/utils";

/** Why a form's button can't run, with a link to where that is fixed. */
export function BlockerNote({ blocker, className }: { blocker: ComposerBlocker; className?: string }) {
  return (
    <p
      role="status"
      className={cn("text-muted-foreground flex flex-wrap items-center gap-x-1.5 text-xs leading-relaxed", className)}
    >
      <span>{blocker.sentence}</span>
      {blocker.link && (
        <Link
          to={blocker.link.to}
          className="text-foreground inline-flex items-center gap-0.5 font-medium underline underline-offset-4"
        >
          {blocker.link.label}
          <ArrowUpRightIcon className="size-3" aria-hidden="true" />
        </Link>
      )}
    </p>
  );
}
