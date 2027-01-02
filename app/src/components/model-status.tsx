/** Small status pill shared by the model picker and the Models screen. */

import { getText, useText } from "@/i18n/app";
import { modelsText } from "@/i18n/en/app/models";
import type { ModelStatus } from "@/lib/api";
import { cn } from "@/lib/utils";

/** LED colours, from the shared signal set: green is ready, amber needs
 *  something, red failed, and teal — the brand's own signal — is the one
 *  model actually resident and live. An unlit lens for "not here". */
const DOT: Record<ModelStatus, string> = {
  not_installed: "",
  needs_runtime: "text-warn",
  installed: "text-ok",
  downloading: "text-warn",
  loaded: "text-signal",
  incomplete: "text-warn",
  error: "text-danger",
};

export function ModelStatusPill({
  status,
  browser = false,
  runtimeOutdated,
  className,
}: {
  status: ModelStatus;
  browser?: boolean;
  /** The model's `runtime_outdated`: relabels needs_runtime. */
  runtimeOutdated?: boolean;
  className?: string;
}) {
  const t = useText(modelsText);
  return (
    <span
      className={cn(
        "text-muted-foreground inline-flex items-center gap-1.5 text-xs whitespace-nowrap",
        className,
      )}
    >
      <span
        className={cn("sb-led size-1.5", DOT[status])}
        data-off={status === "not_installed" || undefined}
        data-live={status === "downloading" || status === "loaded" || undefined}
        aria-hidden="true"
      />
      {browser && status === "not_installed" ? t.browserStatus.notInstalled : browser && status === "installed" ? t.browserStatus.installed : browser && status === "downloading" ? t.browserStatus.downloading : modelStatusLabel(status, runtimeOutdated)}
    </span>
  );
}

/** "Runtime missing" would be wrong for a runtime that is there but too old, and
 *  "Installed" for weights without one: that is what sends someone to Generate
 *  only to be told to run pip. */
export function modelStatusLabel(status: ModelStatus, runtimeOutdated?: boolean): string {
  const t = getText(modelsText);
  return status === "needs_runtime" && runtimeOutdated ? t.statusOutdated : t.status[status];
}
