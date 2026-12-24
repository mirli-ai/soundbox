import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useModelReview } from "./model-consent";

export function ModelReview() {
  const review = useModelReview(s => s.current);
  if (!review) return null;
  return <Review key={review.model.id} {...review} />;
}

function Review({ model, finish }: NonNullable<ReturnType<typeof useModelReview.getState>["current"]>) {
  const [rights, setRights] = useState(false);
  const [terms, setTerms] = useState(false);
  const research = model.task === "sep";
  const { license } = model;
  const url = license.name === "Apache 2.0" ? "https://www.apache.org/licenses/LICENSE-2.0" : license.url;
  return <Dialog open onOpenChange={open => { if (!open) finish(false); }}>
    <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-md">
      <DialogHeader>
        <DialogTitle>Before using {model.name}</DialogTitle>
        <DialogDescription>
          Mirli claims no ownership of your inputs or outputs. You’re responsible for how you use them.
          Model terms and other people’s rights may limit what you can publish or sell.
        </DialogDescription>
      </DialogHeader>
      <div className="bg-muted/50 grid gap-2 rounded-lg border p-3 text-sm">
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {url && <a className="underline underline-offset-4" href={url} target="_blank" rel="noreferrer">{license.name}</a>}
          {model.hf_repo && <a className="underline underline-offset-4" href={"https://huggingface.co/" + model.hf_repo} target="_blank" rel="noreferrer">Model card</a>}
        </div>
        {license.note && <p>{license.note}</p>}
        {(model.browser_bytes ?? 0) > 1e9 && (
          <p>First load can transfer {((model.browser_bytes ?? 0) / 1e9).toFixed(1)} GB.
            Phones may run out of memory. Use Wi-Fi or try a desktop.</p>
        )}
        {research && <p>Scientific use only. The first split loads 181 MB.</p>}
        {model.family === "stable_audio" && <a href="https://stability.ai/license" target="_blank" rel="noreferrer" className="underline">Stability AI commercial terms</a>}
      </div>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" className="mt-0.5 size-4 shrink-0" checked={rights} onChange={e => setRights(e.target.checked)} />
        <span>I have the rights and permissions needed for {research ? "the recordings I process" : model.task === "image" ? "the material I use for covers" : "the text, lyrics and voices I use"}.</span>
      </label>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" className="mt-0.5 size-4 shrink-0" checked={terms} onChange={e => setTerms(e.target.checked)} />
        <span>I agree to the model terms{research ? " and will use these weights only for scientific research" : ""}.</span>
      </label>
      <p className="text-muted-foreground text-xs">This browser will remember your agreement for this model until its terms change or you clear site data.</p>
      <DialogFooter>
        <Button variant="outline" onClick={() => finish(false)}>Cancel</Button>
        <Button disabled={!rights || !terms} onClick={() => finish(true)}>Continue</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
