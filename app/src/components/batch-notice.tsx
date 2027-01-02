/** Says when a batch is done, with a way to its results: one is often left to
 *  run while its page is closed. Render once, in the shell. */

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { getText } from "@/i18n/app";
import { libraryText } from "@/i18n/en/app/library";
import { sharedText } from "@/i18n/en/app/shared";
import { useJobs } from "@/lib/queries";

export function BatchNotice() {
  const { data } = useJobs();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const active = useRef(new Set<string>());
  useEffect(() => {
    for (const { id, kind, status } of data ?? []) {
      if (kind !== "batch") continue;
      if (status === "queued" || status === "running") active.current.add(id);
      else if (active.current.delete(id)) {
        void qc.invalidateQueries({ queryKey: ["sounds"] });
        const page = `/library/batch?job=${id}`;
        if (status !== "done" || window.location.hash.endsWith(page)) continue;
        const t = getText(libraryText).batch;
        toast(`${t.title} · ${getText(sharedText).done}`, { action: { label: t.open, onClick: () => navigate(page) } });
      }
    }
  }, [data, qc, navigate]);
  return null;
}
