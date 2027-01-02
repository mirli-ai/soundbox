/**
 * The audiobook pages' own tabs: the books you are making, the shelf you
 * listen from, and Explore. The sidebar has one Audiobooks entry for all
 * three, so this is where you move between them.
 */

import { NavLink } from "react-router-dom";

import { useText } from "@/i18n/app";
import { listenText } from "@/i18n/en/app/listen";
import { cn } from "@/lib/utils";

const TABS = [
  { to: "/audiobooks", key: "make", end: true }, // [audiobooks:core]
  { to: "/listen", key: "listen", end: true },
  { to: "/listen/explore", key: "explore", end: false },
] as const;

export function ListenTabs() {
  const t = useText(listenText).tabs;
  return (
    <nav data-tour="ln-tabs" aria-label={t.label} className="bg-muted inline-flex rounded-lg p-0.5">
      {TABS.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          className={({ isActive }) =>
            cn(
              "rounded-md px-3 py-1 text-sm font-medium transition-colors",
              isActive ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )
          }
        >
          {t[tab.key]}
        </NavLink>
      ))}
    </nav>
  );
}
