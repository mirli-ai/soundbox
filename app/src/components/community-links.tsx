/**
 * Two quiet asks: a star on GitHub, and Mirli Cloud.
 *
 * The star is an outline pill in the top bar, in the log face (`label-caps`),
 * the same pill the site's panel bar draws (components/site/site-frame.tsx),
 * so the app and the site read as one product. It is never a fill or a
 * colour: the dusk-log rules keep the beak yellow for "sound is happening
 * here", and an ask that shouts would cost more goodwill than the star is
 * worth.
 *
 * Mirli Cloud is deliberately not in the top bar: a standing upsell in the
 * corner of every page is too loud for someone who already runs Mirli. It sits
 * in the sidebar's footer beside About (app-sidebar.tsx) and in the "You"
 * sheet, where it opens an in-app sign-up dialog (cloud-signup-dialog.tsx), and
 * among the desktop splash's tips.
 *
 * The star count comes from the server (`stars` on `/api/update`), which
 * refreshes it every 15 minutes from mirli.app/api/stars while update checks
 * are on (server/src/updateCheck.ts); the page never asks GitHub itself. With
 * update checks off the pill still links to the repository, without a number,
 * and nothing leaves the machine until it is pressed.
 *
 * In the desktop app any link to another site opens in the default browser
 * (`routeExternalLinksToBrowser` in lib/desktop.ts), where the person is signed
 * in to GitHub and can actually star.
 */

import { StarIcon } from "@/lib/icons";

import { REPO_URL } from "@/lib/marketing-links";
import { useUpdateStatus } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { count, useText } from "@/i18n/app";
import { shellText } from "@/i18n/en/app/shell";

/** `src` values the waitlist records, so it can tell the app's asks apart from
 *  the site's. Lowercase, digits and dashes, at most 32 characters. */
export type CloudSource = "app-sidebar" | "app-you" | "app-splash";

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });

/** 1284 → "1.3K"; under a thousand, the number as it is. */
export function formatStars(n: number): string {
  return n < 1000 ? String(n) : compact.format(n);
}

/** The repository's star count, or null when it is not known. */
export function useStarCount(): number | null {
  const { data } = useUpdateStatus();
  return typeof data?.stars === "number" ? data.stars : null;
}

const pill =
  "label-caps border-border-strong text-foreground hover:bg-accent focus-visible:ring-ring/50 inline-flex shrink-0 items-center gap-1.5 rounded-full border outline-none transition-colors focus-visible:ring-3";

/** "☆ Star | 1.3K", linking to the repository. */
export function StarPill({ className }: { className?: string }) {
  const stars = useStarCount();
  const t = useText(shellText).star;
  return (
    <a
      href={REPO_URL}
      target="_blank"
      rel="noreferrer noopener"
      title={t.title}
      aria-label={stars === null ? t.label : count(t.labelWithCount, stars)}
      className={cn(pill, "h-7 px-3", className)}
    >
      <StarIcon className="size-3.5" aria-hidden="true" />
      {t.button}
      {stars !== null && (
        <>
          <span aria-hidden="true" className="bg-border-strong/60 -my-1 h-3.5 w-px" />
          <span className="tabular-nums">{formatStars(stars)}</span>
        </>
      )}
    </a>
  );
}

/**
 * The star, for the right end of a top bar. Hidden below 1024px, where the bar
 * is short of room once a page puts its tools in it; phones get the same link
 * in the "You" sheet.
 */
export function CommunityLinks({ className }: { className?: string }) {
  return (
    <div className={cn("hidden shrink-0 items-center lg:flex", className)}>
      <StarPill />
    </div>
  );
}
