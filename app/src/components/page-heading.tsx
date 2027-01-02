/**
 * The top of a page: its title, an optional line under it, and its actions.
 *
 * Every page had its own, in four sizes. The face and the capitals come from
 * the `h1` rule in index.css; the size comes from here.
 */

import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function PageHeading({
  title,
  children,
  actions,
  className,
  tour,
}: {
  title: ReactNode;
  /** A count or a state. Not an explanation of the page. */
  children?: ReactNode;
  /** Buttons or a search box, at the far end of the row. */
  actions?: ReactNode;
  className?: string;
  /** The tour step that points at this heading. */
  tour?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-3", className)}>
      <div className="max-w-2xl min-w-0" data-tour={tour}>
        <h1 className="text-3xl break-words">{title}</h1>
        {children != null && <div className="text-muted-foreground mt-1 text-sm empty:hidden">{children}</div>}
      </div>
      {actions}
    </div>
  );
}
