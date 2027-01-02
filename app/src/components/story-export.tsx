/** Where a story's export was written: the file, its folder, and ways to it. */

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useText } from "@/i18n/app";
import { exportText } from "@/i18n/en/app/export";
import { formatDuration } from "@/lib/format";
import { DownloadIcon, FileAudioIcon, FolderOpenIcon, XIcon } from "@/lib/icons";
import { useCan } from "@/lib/queries";
import { soundExportApi, type SoundExport } from "@/lib/sound-export";

export function StoryFileRow({ made, onDismiss }: { made: SoundExport; onDismiss: () => void }) {
  const can = useCan();
  const t = useText(exportText).master;
  const file = made.manifest.sounds[0];
  if (!file) return null;
  const url = soundExportApi.downloadUrl(made.id, file.file);
  return (
    <div className="border-border/60 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border px-3 py-2">
      <FileAudioIcon className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1 basis-48">
        <p className="flex items-baseline gap-2 text-sm">
          <span className="truncate font-medium">{file.file}</span>
          <span className="readout text-muted-foreground shrink-0 text-xs">{formatDuration(file.duration_s)}</span>
        </p>
        <p className="text-muted-foreground truncate text-xs" title={made.folder}>
          {made.folder}
        </p>
      </div>
      <div className="ml-auto flex items-center gap-1">
        {url && (
          <Button variant="outline" size="sm" asChild>
            <a href={url} download>
              <DownloadIcon />
              {t.download}
            </a>
          </Button>
        )}
        {can.reveal && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => void soundExportApi.reveal(made.id).catch(() => toast.error(t.folderFailed))}
          >
            <FolderOpenIcon />
            {t.showFile}
          </Button>
        )}
        <Button variant="ghost" size="icon-sm" aria-label={t.dismiss} onClick={onDismiss}>
          <XIcon />
        </Button>
      </div>
    </div>
  );
}
