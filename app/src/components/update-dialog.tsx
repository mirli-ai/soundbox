/**
 * The way to a newer version: what's in it, and one button.
 *
 * In the desktop app the button downloads the update and reopens Mirli on it
 * (src-tauri/src/updater.rs). Closing the window while it downloads leaves the
 * app alone: only this component asks for the install, and only while it is
 * open. A browser, Docker or a source checkout can't replace itself, so there
 * {@link UpdateLink} goes to the release page instead.
 */

import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { useSidebar } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { Toaster } from "@/components/ui/sonner";
import {
  checkAppUpdate,
  downloadAppUpdate,
  installAppUpdate,
  isDesktop,
} from "@/lib/desktop";
import { useJobs, useUpdateStatus } from "@/lib/queries";
import { parseReleaseNotes } from "@/lib/release-notes";
import { count, useText } from "@/i18n/app";
import { shellText } from "@/i18n/en/app/shell";
import { fmt } from "@/i18n/format";

/** The button or link that starts an update. Renders nothing without one. */
export function UpdateLink({ children, ...props }: { children: ReactNode } & ComponentProps<"button">) {
  const { data: status } = useUpdateStatus();
  const [open, setOpen] = useState(false);
  if (!status?.available || !status.url) return null;
  if (!isDesktop()) {
    // The rest of the props too: the sidebar's button and tooltip pass theirs.
    return (
      <a
        {...(props as ComponentProps<"a">)}
        href={status.url}
        target="_blank"
        rel="noreferrer noopener"
      >
        {children}
      </a>
    );
  }
  return (
    <>
      <button type="button" {...props} onClick={() => setOpen(true)}>
        {children}
      </button>
      <UpdateDialog open={open} onOpenChange={setOpen} latest={status.latest ?? ""} url={status.url} />
    </>
  );
}

const TOAST_ID = "app-update";
const DISMISSED_KEY = "mirli-update-dismissed";

/** The version whose toast was closed. Storage can be missing or throw. */
function dismissedVersion(): string | null {
  try {
    return localStorage.getItem(DISMISSED_KEY);
  } catch {
    return null;
  }
}

/**
 * The toast that says a new version is out, bottom left, over the loaded app.
 * It waits to be closed, and closing it is for good for that version; the
 * sidebar keeps its own, quieter notice.
 *
 * It has a toaster of its own because the app's sits bottom right, and to
 * stand beside the sidebar and above the player rather than on top of them.
 */
export function UpdateToast() {
  const { data: status } = useUpdateStatus();
  const { state, isMobile } = useSidebar();
  const t = useText(shellText).update;
  const [open, setOpen] = useState(false);
  const version = status?.available ? status.latest : null;
  const url = status?.url ?? null;

  // The version on show. Sonner reports a toast we take down ourselves the
  // same way as one the person closed, and only theirs should be remembered.
  const showing = useRef<string | null>(null);
  useEffect(() => {
    if (!version || !url) {
      showing.current = null;
      toast.dismiss(TOAST_ID);
      return;
    }
    if (dismissedVersion() === version) return;
    showing.current = version;
    const dismissed = () => {
      if (showing.current !== version) return;
      try {
        localStorage.setItem(DISMISSED_KEY, version);
      } catch {
        // It shows again next time, which is the worst that can happen.
      }
    };
    toast(fmt(t.toast, { version }), {
      id: TOAST_ID,
      toasterId: TOAST_ID,
      duration: Infinity,
      onDismiss: dismissed,
      action: {
        label: t.action,
        onClick: () => {
          dismissed();
          if (isDesktop()) setOpen(true);
          else window.open(url, "_blank", "noopener");
        },
      },
    });
  }, [version, url, t]);

  const beside = isMobile
    ? "var(--rail-w, 0px)"
    : state === "expanded"
      ? "var(--sidebar-width)"
      : "var(--sidebar-width-icon)";
  const above = "var(--dock-h, 0px) + var(--tabbar-h, 0px)";
  return (
    <>
      <Toaster
        containerAriaLabel={t.label}
        id={TOAST_ID}
        position="bottom-left"
        closeButton
        offset={{ left: `calc(${beside} + 1.5rem)`, bottom: `calc(${above} + 1.5rem)` }}
        mobileOffset={{ left: `calc(${beside} + 1rem)`, bottom: `calc(${above} + 1rem)` }}
      />
      {version && url && <UpdateDialog open={open} onOpenChange={setOpen} latest={version} url={url} />}
    </>
  );
}

type Step = { at: "idle" } | { at: "downloading"; percent: number } | { at: "installing" } | { at: "failed" };

function UpdateDialog({
  open,
  onOpenChange,
  latest,
  url,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  latest: string;
  url: string;
}) {
  const t = useText(shellText).update;
  // Null when this copy can't update itself (a source checkout) or GitHub has
  // not caught up with the version the daily check named. Asked even when the
  // browser says it is offline, so that it fails and says so instead of waiting.
  const update = useQuery({
    queryKey: ["app-update"],
    queryFn: checkAppUpdate,
    enabled: open,
    retry: false,
    staleTime: 0,
    networkMode: "always",
  });
  const checking = update.isFetching && !update.data;
  const { data: jobs } = useJobs();
  const active = jobs?.filter((j) => j.status === "queued" || j.status === "running").length ?? 0;
  const [step, setStep] = useState<Step>({ at: "idle" });
  // Which press is current. Closing the window moves it on, so a download
  // that finishes afterwards installs nothing.
  const attempt = useRef(0);
  useEffect(() => () => void attempt.current++, []);

  const version = update.data?.version ?? latest;
  const notes = parseReleaseNotes(update.data?.notes ?? "");
  const busy = step.at === "downloading" || step.at === "installing";

  const change = (next: boolean) => {
    if (step.at === "installing") return;
    if (!next) {
      attempt.current++;
      setStep({ at: "idle" });
    }
    onOpenChange(next);
  };

  const start = async () => {
    const mine = ++attempt.current;
    const current = () => attempt.current === mine;
    setStep({ at: "downloading", percent: 0 });
    try {
      await downloadAppUpdate((percent) => {
        if (current()) setStep({ at: "downloading", percent });
      });
      if (!current()) return;
      setStep({ at: "installing" });
      await installAppUpdate();
    } catch (err) {
      console.error("could not update", err);
      if (current()) setStep({ at: "failed" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Mirli {version}</DialogTitle>
          <DialogDescription className="sr-only">{t.whatsNew}</DialogDescription>
        </DialogHeader>

        {checking ? (
          <div className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        ) : (
          notes.length > 0 && (
            <div className="max-h-[50vh] space-y-4 overflow-y-auto text-sm">
              {notes.map((section) => (
                <section key={section.title} className="space-y-1.5">
                  <h3 className="font-medium">{section.title}</h3>
                  <ul className="text-muted-foreground list-disc space-y-1.5 pl-4">
                    {section.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )
        )}

        {!checking && !update.data && (
          <p className={update.isError ? "text-danger text-sm" : "text-sm"} role="alert">
            {update.isError ? t.checkFailed : t.notHereYet}
          </p>
        )}
        {busy && (
          <div className="space-y-1.5" role="status">
            <p className="text-sm">
              {step.at === "downloading" ? fmt(t.downloading, { percent: step.percent }) : t.installing}
            </p>
            <Progress value={step.at === "downloading" ? step.percent : 100} aria-label={t.progress} />
          </div>
        )}
        {step.at === "failed" && (
          <p className="text-danger text-sm" role="alert">
            {t.failed}
          </p>
        )}
        {update.data && active > 0 && step.at !== "installing" && (
          <p className="text-sm">
            {count(t.stopsJobs, active)}
          </p>
        )}

        <DialogFooter>
          <Button variant="outline" asChild>
            <a href={url} target="_blank" rel="noreferrer noopener">
              {t.releasePage}
            </a>
          </Button>
          {update.data || checking ? (
            <Button disabled={busy || !update.data} onClick={() => void start()}>
              {t.downloadAndRestart}
            </Button>
          ) : (
            <Button onClick={() => void update.refetch()}>{t.tryAgain}</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
