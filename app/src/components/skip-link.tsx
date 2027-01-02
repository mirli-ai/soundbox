/** The first Tab stop: past the sidebar and the header, to the page.
 *  Hidden until it has the focus. */

import { useText } from "@/i18n/app";
import { shellText } from "@/i18n/en/app/shell";

export const MAIN_ID = "main";

export function SkipLink() {
  const t = useText(shellText).header;
  return (
    <a
      href={`#${MAIN_ID}`}
      onClick={(event) => {
        // The router reads the hash as a route, so the jump is made by hand.
        event.preventDefault();
        document.getElementById(MAIN_ID)?.focus();
      }}
      className="bg-popover text-popover-foreground ring-ring sr-only rounded-md px-3 py-2 text-sm font-medium focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-3 focus:py-2 focus:ring-2"
    >
      {t.skipToContent}
    </a>
  );
}
