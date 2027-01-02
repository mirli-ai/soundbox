import { useEffect, useState } from "react";

import { useNewInstall } from "@/hooks/use-new-install";
import { firstSidebarOpen, savedSidebarOpen, saveSidebarOpen } from "@/lib/sidebar-start";
import { useUiPrefs, wantsRail } from "@/lib/ui-prefs";

/** The sidebar's open state: what was last chosen, or for a browser with
 *  nothing saved, labels for a new install and as it was for everyone else. */
export function useSidebarOpen(pathname: string) {
  const newInstall = useNewInstall();
  // Read once, before anything folds the sidebar: the Studio folds it by
  // itself, and the kit writes that to the cookie too.
  const [cookie] = useState(() => document.cookie);
  const [open, onOpenChange] = useState(() => savedSidebarOpen() ?? firstSidebarOpen(false, cookie));
  const keepExpanded = useUiPrefs((s) => s.sidebarKeepExpanded);
  // Where the sidebar folds itself, unfolding it is for that visit only.
  const folds = wantsRail(pathname) && !keepExpanded;
  useEffect(() => {
    if (newInstall === undefined || savedSidebarOpen() !== null) return;
    const first = firstSidebarOpen(newInstall, cookie);
    saveSidebarOpen(first);
    if (!folds) onOpenChange(first);
  }, [newInstall, cookie, folds]);
  const onUserToggle = (next: boolean) => {
    if (!folds) saveSidebarOpen(next);
  };
  return { open, onOpenChange, onUserToggle };
}
