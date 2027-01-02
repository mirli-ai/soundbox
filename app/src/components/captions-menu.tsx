import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { useText } from "@/i18n/app";
import { exportText } from "@/i18n/en/app/export";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { api, type CaptionFormat } from "@/lib/api";
import { saveBlob } from "@/lib/format";
import { CaptionsIcon } from "@/lib/icons";

/** Downloads a story's spoken lines as a caption file, beside Export. */
export function CaptionsMenu({
  storyId,
  title,
  disabled,
}: {
  storyId: string;
  title: string;
  disabled?: boolean;
}) {
  const t = useText(exportText).captions;
  const [speakers, setSpeakers] = useState(true);
  const download = useMutation<void, Error, CaptionFormat>({
    mutationFn: async (format) => {
      const text = await api.storyCaptions(storyId, { format, speakers });
      const stem = title.replace(/[\\/:*?"<>|]+/g, "").trim() || "story";
      saveBlob(new Blob([text], { type: "text/plain;charset=utf-8" }), `${stem}.${format}`);
    },
    onError: (error) => toast.error(error.message || t.failed),
  });

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="icon-sm"
          aria-label={t.export}
          title={t.export}
          disabled={disabled || download.isPending}
        >
          <CaptionsIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuLabel className="text-muted-foreground text-xs font-normal">
          {t.title}
        </DropdownMenuLabel>
        <DropdownMenuItem onSelect={() => download.mutate("srt")}>SRT</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => download.mutate("vtt")}>VTT</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuCheckboxItem
          checked={speakers}
          onCheckedChange={(on) => setSpeakers(Boolean(on))}
          onSelect={(e) => e.preventDefault()}
        >
          {t.speakerNames}
        </DropdownMenuCheckboxItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
