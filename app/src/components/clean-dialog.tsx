/** Takes noise, hum and echo out of a recording of speech. The job runs on after the window closes. */

import { useState } from "react";

import { useText } from "@/i18n/app";
import { sharedText } from "@/i18n/en/app/shared";
import { soundText } from "@/i18n/en/app/sound";
import { fmt } from "@/i18n/format";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { CleanSettings, Sound } from "@/lib/api";
import { useCan, useCleanInfo, useCleanSound } from "@/lib/queries";
import { formatBytes } from "@/lib/format";

const PARTS = ["noise", "hum", "echo"] as const;

export function CleanDialog({ sound, onClose }: { sound: Sound; onClose: () => void }) {
  const t = useText(soundText).clean;
  const shared = useText(sharedText);
  const can = useCan();
  const { data: info } = useCleanInfo();
  const [picked, setSettings] = useState<CleanSettings>({ noise: true, hum: true, echo: false });
  const runtime = info?.noise.runtime ?? "ready";
  const noiseAllowed = runtime === "ready" && can.local_models && (can.downloads || Boolean(info?.noise.installed));
  const settings = { ...picked, noise: picked.noise && noiseAllowed };
  const clean = useCleanSound();

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t.title}</DialogTitle>
          <DialogDescription className="truncate">{sound.name}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          {PARTS.map((part) => (
            <div key={part} className="flex items-center justify-between gap-3">
              <Label htmlFor={`clean-${part}`}>{t[part]}</Label>
              <div className="flex items-center gap-3">
                {part === "noise" && runtime !== "ready" && (
                  <span className="text-muted-foreground text-xs">{t.noiseNeeds[runtime]}</span>
                )}
                {part === "noise" && settings.noise && info && !info.noise.installed && (
                  <span className="text-muted-foreground text-xs">
                    {fmt(t.noiseDownload, { size: formatBytes(info.noise.size_bytes) })}
                  </span>
                )}
                <Switch
                  id={`clean-${part}`}
                  disabled={part === "noise" && !noiseAllowed}
                  checked={settings[part]}
                  onCheckedChange={(on) => setSettings((s) => ({ ...s, [part]: on }))}
                />
              </div>
            </div>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {shared.cancel}
          </Button>
          <Button
            disabled={clean.isPending || !PARTS.some((part) => settings[part])}
            onClick={() => clean.mutate({ id: sound.id, settings }, { onSuccess: onClose })}
          >
            {t.start}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
