import { useState } from "react";
import { create } from "zustand";
import { toast } from "sonner";
import { LockIcon } from "@/lib/icons";
import { webEvents } from "@/lib/web-events";
import { SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { analyticsChoice } from "./analytics";
import { setAnalytics, countsAllowed, exported, production, setCounts, shareOnce, sharing } from "./telemetry";

const useAnalytics = create(() => ({ choice: analyticsChoice() }));
function decide(enabled: boolean) {
  try {
    setAnalytics(enabled);
    useAnalytics.setState({ choice: analyticsChoice() });
  } catch { toast.error("Cannot save your preference"); }
}

const disclosure = "Google Analytics uses cookies to measure repeat visits, traffic sources, country, model loads, generations and exports. We exclude prompts, lyrics and audio.";

/** At the top of the page, not over it: the create form and its button hold the
 *  bottom of the screen. */
export function AnalyticsNotice() {
  const choice = useAnalytics(s => s.choice);
  if (choice !== null || !countsAllowed()) return null;
  return <aside aria-label="Optional analytics" className="bg-popover text-popover-foreground mx-3 mt-3 rounded-xl border p-4">
    <p className="text-sm">{disclosure} Change this anytime in Privacy.</p>
    <div className="mt-3 flex gap-2">
      <Button className="flex-1" variant="outline" onClick={() => decide(false)}>No thanks</Button>
      <Button className="flex-1" variant="outline" onClick={() => decide(true)}>Allow analytics</Button>
    </div>
  </aside>;
}

type Submission = { prompt: string; model: string; downloaded: boolean };
const useReview = create<{ submission?: Submission }>(() => ({}));
if (sharing) webEvents.share = ({ prompt, model, file }) =>
  useReview.setState({ submission: { prompt, model, downloaded: exported.has(file) } });

export function PrivacyMenu() {
  const choice = useAnalytics(s => s.choice);
  const [enabled, setEnabled] = useState(countsAllowed);
  const submission = useReview(s => s.submission);
  const [permission, setPermission] = useState(false);
  const [busy, setBusy] = useState(false);
  const close = () => { setPermission(false); useReview.setState({ submission: undefined }); };
  async function send() {
    if (!submission || busy || !permission) return;
    setBusy(true);
    try {
      if (!await shareOnce(submission.model, submission.prompt, submission.downloaded)) throw new Error();
      toast.success("Prompt shared with Mirli");
      close();
    } catch { toast.error("Could not confirm sharing. Please try again later."); }
    finally { setBusy(false); }
  }
  return <SidebarMenuItem>
    <Dialog>
      <DialogTrigger asChild>
        <SidebarMenuButton tooltip="Privacy"><LockIcon /><span>Privacy</span></SidebarMenuButton>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Privacy</DialogTitle>
          <DialogDescription>Your sounds and prompts are saved in this browser. Clearing site data removes them.</DialogDescription>
        </DialogHeader>
        <p className="text-muted-foreground text-sm">The featured effects library and empty splitter can load Google AdSense separately from optional analytics. <a href="/ad-privacy.html" target="_blank" rel="noreferrer" className="underline">Ad privacy and controls</a></p>
        <label className="flex items-center justify-between text-sm font-medium">
          Share usage counts
          <Switch checked={enabled} disabled={!production} onCheckedChange={value => {
            try { setCounts(value); useAnalytics.setState({ choice: analyticsChoice() }); } catch { toast.error("Cannot save your preference"); }
            setEnabled(countsAllowed());
          }} />
        </label>
        <p className="text-muted-foreground text-sm">Mirli counts model terms shown, accepted or cancelled, model loads, generation times, prompt lengths, playback and exports. These counts exclude your text, audio and identifiers. Do Not Track and Global Privacy Control turn them off.</p>
        <label className="flex items-center justify-between text-sm font-medium">
          Google Analytics
          <Switch checked={enabled && choice === "on"} disabled={!enabled} onCheckedChange={decide} />
        </label>
        <p className="text-muted-foreground text-sm">{disclosure}</p>
        {!production && <p className="text-sm">Collection is off on this site.</p>}
        {sharing && <p className="text-sm">You can separately share one prompt from a sound’s menu after reviewing it.</p>}
      </DialogContent>
    </Dialog>
    <Dialog open={!!submission} onOpenChange={open => { if (!open && !busy) close(); }}>
      {submission && <DialogContent>
        <DialogHeader>
          <DialogTitle>Share this prompt with Mirli?</DialogTitle>
          <DialogDescription>Mirli can review this text for 30 days to improve generation. Leave out sensitive information. Audio and separate lyrics stay on this device.</DialogDescription>
        </DialogHeader>
        <pre className="bg-muted max-h-52 overflow-auto rounded-md p-3 text-sm whitespace-pre-wrap break-all">{submission.prompt}</pre>
        <p className="text-sm">Model · {submission.model}<br />Export requested in this tab · {submission.downloaded ? "Yes" : "No"}</p>
        {submission.prompt.length > 4000 && <p>Only prompts up to 4,000 characters can be shared.</p>}
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" className="mt-0.5 size-4 shrink-0" checked={permission} onChange={e => setPermission(e.target.checked)} />
          <span>I have permission to share this text with Mirli for review.</span>
        </label>
        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={close}>Cancel</Button>
          <Button disabled={!permission || busy || submission.prompt.length > 4000} onClick={send}>Share once</Button>
        </DialogFooter>
      </DialogContent>}
    </Dialog>
  </SidebarMenuItem>;
}
