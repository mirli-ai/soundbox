import { creatorHref } from "@/lib/marketing-links";
import { Button } from "@/components/ui/button";
import { SparklesIcon } from "@/lib/icons";

type Kind = "music" | "voice" | "sfx";

// Only public examples belong here. User edits stay inside the browser app.
export function TryPrompt({ kind, prompt, lyrics, voice }: {
  kind: Kind;
  prompt: string;
  lyrics?: string;
  voice?: string;
}) {
  const href = creatorHref(kind, prompt, lyrics, voice);
  return (
    <Button asChild variant="ghost" size="icon-sm">
      <a href={href} title="Try in browser" aria-label="Try this example in your browser">
        <SparklesIcon />
      </a>
    </Button>
  );
}
