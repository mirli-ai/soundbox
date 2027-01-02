/** Take a dub's lines from a subtitle file instead of from what is heard. */

import { useRef, useState } from "react";

import { languageOption } from "@/components/dub/model";
import { SUBTITLE_ACCEPT } from "@/components/dub/subtitle-file";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { DubLanguageInfo } from "@/lib/dub-api";
import { CaptionsIcon, UploadIcon } from "@/lib/icons";

export function UseSubtitles({
  languages,
  spoken,
  disabled,
  onFile,
}: {
  languages: DubLanguageInfo[];
  /** What the video is known to be in. */
  spoken: string | null;
  disabled: boolean;
  onFile: (file: File, language: string) => void;
}) {
  const picker = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const language = picked ?? (languages.some((l) => l.code === spoken) ? spoken : null);
  return (
    <>
      <input
        ref={picker}
        type="file"
        accept={SUBTITLE_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-label="Subtitle file"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file || !language) return;
          setOpen(false);
          onFile(file, language);
        }}
      />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="ghost" className="pointer-coarse:h-11" disabled={disabled}>
            <CaptionsIcon />
            Use a subtitle file
          </Button>
        </PopoverTrigger>
        <PopoverContent side="bottom" className="space-y-3">
          <div className="space-y-1.5">
            <Label>Subtitle language</Label>
            <Combobox
              aria-label="Subtitle language"
              searchPlaceholder="Search languages"
              className="pointer-coarse:h-11"
              value={language}
              options={languages.map(languageOption)}
              onChange={setPicked}
            />
          </div>
          <Button className="w-full pointer-coarse:h-11" disabled={!language} onClick={() => picker.current?.click()}>
            <UploadIcon />
            Choose SRT or VTT
          </Button>
        </PopoverContent>
      </Popover>
    </>
  );
}
