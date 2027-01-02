/**
 * Choosing where audio is played, and proving the choice works.
 *
 * This exists because a silent system default is indistinguishable from a
 * broken app: the browser resolves play(), the button flips to Pause, and the
 * clock sits at zero. The test tone measures whether playback actually
 * advanced, so the answer is "your output is dead", not "no sound happened".
 */

import { useEffect, useState } from "react";
import { PlayIcon, RefreshCwIcon } from "@/lib/icons";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useText } from "@/i18n/app";
import { settingsText } from "@/i18n/en/app/settings";
import { rich } from "@/i18n/format";
import { playTestTone, useOutputStore } from "@/lib/audio-output";

const SYSTEM_DEFAULT = "__default__";

export function OutputDeviceCard() {
  const text = useText(settingsText);
  const t = text.output;
  const { sinkId, devices, labelsHidden, supported, setSinkId, refresh, requestLabels } =
    useOutputStore();
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    void refresh();
    const md = navigator.mediaDevices;
    if (!md?.addEventListener) return;
    const onChange = () => void refresh();
    md.addEventListener("devicechange", onChange);
    return () => md.removeEventListener("devicechange", onChange);
  }, [refresh]);

  const test = async () => {
    setTesting(true);
    try {
      const advanced = await playTestTone(sinkId);
      if (advanced > 0.1) {
        toast.success(t.testPlayed, {
          description: t.testPlayedDetail,
        });
      } else {
        toast.error(t.testSilent, {
          description: t.testSilentDetail,
        });
      }
    } catch (e) {
      toast.error(t.testFailed, {
        description: e instanceof Error ? e.message : String(e),
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{text.settings["output-device"].label}</CardTitle>
        <CardDescription>
          {t.description}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!supported ? (
          <p className="text-muted-foreground text-sm">
            {t.unsupported}
          </p>
        ) : (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="output-device">{t.output}</Label>
              <div className="flex gap-2">
                <Select
                  value={sinkId === "" ? SYSTEM_DEFAULT : sinkId}
                  onValueChange={(v) => setSinkId(v === SYSTEM_DEFAULT ? "" : v)}
                >
                  <SelectTrigger id="output-device" className="flex-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={SYSTEM_DEFAULT}>{t.systemDefault}</SelectItem>
                    {devices
                      .filter((d) => d.deviceId && d.deviceId !== "default")
                      .map((d) => (
                        <SelectItem key={d.deviceId} value={d.deviceId}>
                          {d.label || t.unnamed}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => void refresh()}
                  aria-label={t.refresh}
                >
                  <RefreshCwIcon />
                </Button>
              </div>
            </div>

            {labelsHidden && (
              <p className="text-muted-foreground text-sm">
                {rich(t.labelsHidden, {
                  show: (c) => (
                    <button
                      type="button"
                      className="text-foreground underline underline-offset-2"
                      onClick={() => void requestLabels().catch(() => toast.error(t.permissionDenied))}
                    >
                      {c}
                    </button>
                  ),
                })}
              </p>
            )}

            <div className="flex items-center gap-3">
              <Button type="button" variant="secondary" onClick={test} disabled={testing}>
                <PlayIcon />
                {testing ? t.playing : t.playTest}
              </Button>
              <span className="text-muted-foreground text-xs">
                {t.testHint}
              </span>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
