/**
 * Settings → Updates: the daily "is there a newer version?" check, with what
 * it sends written next to the switch.
 *
 * The wording is the disclosure. It says exactly what leaves the machine, what
 * the project does with it, and how to stop it, in the place a person looks
 * when they wonder whether the app talks to anyone.
 */

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useText } from "@/i18n/app";
import { settingsText } from "@/i18n/en/app/settings";
import { fmt, rich } from "@/i18n/format";
import { useCheckForUpdate, useSettings, useUpdateSettings, useUpdateStatus } from "@/lib/queries";
import { UpdateLink } from "@/components/update-dialog";
import { isDesktop } from "@/lib/desktop";
import { formatRelative } from "@/lib/format";

export function UpdateSettingsCard() {
  const text = useText(settingsText);
  const t = text.updates;
  const { data: settings } = useSettings();
  const { data: status } = useUpdateStatus();
  const update = useUpdateSettings();
  const check = useCheckForUpdate();

  if (!settings) return null;
  const forcedOff = status?.disabled_by === "env";
  const host = status ? new URL(status.endpoint).host : "mirli.app";
  const tags = {
    b: (c: string) => <span className="text-foreground font-medium">{c}</span>,
    code: (c: string) => <span className="font-mono">{c}</span>,
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t.title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <Label htmlFor="update-check">{text.settings["update-check"].label}</Label>
            <p className="text-muted-foreground text-xs">
              {forcedOff
                ? t.forcedOff
                : t.onByDefault}
            </p>
          </div>
          <Switch
            id="update-check"
            checked={settings.update_check && !forcedOff}
            disabled={forcedOff}
            onCheckedChange={(checked) => update.mutate({ update_check: checked })}
          />
        </div>
        {/* Only the desktop app can replace itself. */}
        {isDesktop() && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Label htmlFor="auto-update">{t.automatic}</Label>
            <Switch
              id="auto-update"
              checked={Boolean(settings.auto_update) && settings.update_check && !forcedOff}
              disabled={forcedOff || !settings.update_check}
              onCheckedChange={(checked) => update.mutate({ auto_update: checked })}
            />
          </div>
        )}

        <div className="text-muted-foreground space-y-2 border-t pt-4 text-xs leading-relaxed">
          <p>{rich(t.sends, tags, { host, version: status?.current ?? "…" })}</p>
          <p>{rich(t.keeps, tags)}</p>
        </div>

        {status?.enabled && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
            <p className="text-sm">
              {status.available ? (
                <>
                  {fmt(t.available, { latest: status.latest ?? "", current: status.current })}{" "}
                  <UpdateLink className="underline underline-offset-4">{t.seeChanges}</UpdateLink>
                </>
              ) : status.latest ? (
                fmt(t.latest, { current: status.current })
              ) : (
                <span className="text-muted-foreground">
                  {status.error ? t.failed : t.never}
                </span>
              )}
              {status.checked_at && (
                <span className="text-muted-foreground">
                  {" "}
                  {fmt(t.checked, { when: formatRelative(status.checked_at) })}
                </span>
              )}
            </p>
            <Button
              variant="outline"
              size="sm"
              disabled={check.isPending}
              onClick={() => check.mutate()}
            >
              {check.isPending ? t.checking : t.checkNow}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
