/**
 * The pronunciation dictionary: this book's rules and the shared dictionary
 * all speech uses. Settings mounts it with no book, for the shared one alone.
 * Rules apply top to bottom, first match wins; book rules
 * come before global ones. Play a term in its sentence, take suggestions
 * from the text, and import or export PLS (W3C) and TXT. Every change marks
 * the voiced paragraphs it affects stale. Mounted by core's inspector.
 *
 * A rule is two lines you edit in place: the word, and how to say it. Its
 * type, match options, order and delete are in the row's menu; suggest,
 * import and export are in the section's menu.
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  DownloadIcon,
  Loader2Icon,
  MoreHorizontalIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  SparklesIcon,
  Trash2Icon,
  UploadIcon,
} from "@/lib/icons";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { useClipPlayer } from "@/components/audiobook/render/use-clip";
import { voiceApi, type RuleInput } from "@/components/audiobook/render/voice-api";
import { PanelSection } from "@/components/audiobook/editor/panel-section";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { errorMessage } from "@/lib/api";
import { abk } from "@/lib/audiobook-queries";
import type { PronunciationKind, PronunciationRule } from "@/lib/audiobook-types";
import { cn } from "@/lib/utils";

const KIND_LABEL: Record<PronunciationKind, string> = { alias: "Alias", ipa: "IPA", cmu: "CMU" };
const PLACEHOLDER: Record<PronunciationKind, string> = {
  alias: "Read as… (e.g. her-MY-oh-nee)",
  ipa: "IPA, e.g. hɝˈmaɪəni",
  cmu: "CMU, e.g. HH ER0 M AY1 AH0 N IY0",
};

export function PronunciationPanel({ bookId }: { bookId: string | null }) {
  const [scope, setScope] = useState<"book" | "global">(bookId ? "book" : "global");
  const dict = scope === "book" ? bookId : null;
  const qc = useQueryClient();
  const key = ["audiobook-voice", "rules", dict ?? "global"] as const;
  const rules = useQuery({ queryKey: key, queryFn: () => voiceApi.listRules(dict) });
  const player = useClipPlayer();
  const [draft, setDraft] = useState<RuleInput>({ term: "", kind: "alias", replacement: "" });
  const [showSuggest, setShowSuggest] = useState(false);
  const suggestions = useQuery({
    queryKey: ["audiobook-voice", "suggest", bookId],
    queryFn: () => voiceApi.suggestTerms(bookId!),
    enabled: showSuggest && bookId !== null,
  });
  const file = useRef<HTMLInputElement>(null);

  const changed = (stale: number) => {
    void qc.invalidateQueries({ queryKey: key });
    void qc.invalidateQueries({ queryKey: ["audiobook-voice", "suggest", bookId] });
    if (stale > 0) {
      if (bookId) {
        void qc.invalidateQueries({ queryKey: abk.book(bookId) });
        void qc.invalidateQueries({ queryKey: abk.allParagraphs(bookId) });
      }
      toast.message(`${stale} voiced paragraph${stale === 1 ? "" : "s"} marked stale.`);
    }
  };
  const fail = (what: string) => (e: unknown) => toast.error(`${what}: ${errorMessage(e)}`);

  const create = useMutation({
    mutationFn: (r: RuleInput) => voiceApi.createRule(dict, r),
    onSuccess: (r) => {
      setDraft({ term: "", kind: draft.kind, replacement: "" });
      changed(r.stale);
    },
    onError: fail("Could not add the rule"),
  });
  const update = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<RuleInput> }) => voiceApi.updateRule(dict, id, patch),
    onSuccess: (r) => changed(r.stale),
    onError: fail("Could not save the rule"),
  });
  const remove = useMutation({
    mutationFn: (id: string) => voiceApi.deleteRule(dict, id),
    onSuccess: (r) => changed(r.stale),
    onError: fail("Could not delete the rule"),
  });
  const reorder = useMutation({
    mutationFn: (ids: string[]) => voiceApi.reorderRules(dict, ids),
    onSuccess: () => changed(0),
    onError: fail("Could not reorder"),
  });
  const importer = useMutation({
    mutationFn: (f: File) => voiceApi.importRules(dict, f),
    onSuccess: (r) => {
      changed(r.stale);
      toast.success(`Imported ${r.added} new and ${r.updated} updated rule${r.added + r.updated === 1 ? "" : "s"}.`, {
        description: r.warnings.slice(0, 3).join(" ") || undefined,
      });
    },
    onError: fail("Import failed"),
  });

  const list = rules.data ?? [];
  const move = (i: number, by: -1 | 1) => {
    const ids = list.map((r) => r.id);
    const j = i + by;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    reorder.mutate(ids);
  };
  const play = (k: string, opts: { rule_id?: string; draft?: RuleInput }) =>
    player.playJob(
      k,
      voiceApi.playTerm(bookId, opts).then((r) => {
        for (const w of r.warnings ?? []) toast.message(w);
        return r;
      }),
    );
  const playIcon = (k: string) =>
    player.active === k ? player.loading ? <Loader2Icon className="animate-spin" /> : <PauseIcon /> : <PlayIcon />;

  return (
    <div>
      <PanelSection
        title={
          bookId ? (
            <span className="flex items-center gap-2">
              {(["book", "global"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={scope === s}
                  onClick={() => setScope(s)}
                  className={cn("transition-colors", scope === s ? "text-foreground" : "hover:text-foreground")}
                >
                  {s === "book" ? "This book" : "All speech"}
                </button>
              ))}
            </span>
          ) : (
            "Rules"
          )
        }
        action={
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="icon-xs" variant="ghost" aria-label="More for the dictionary" title="More">
                <MoreHorizontalIcon />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              {scope === "book" ? (
                <DropdownMenuItem onSelect={() => setShowSuggest(true)}>
                  <SparklesIcon />
                  Suggest terms from the text
                </DropdownMenuItem>
              ) : null}
              <DropdownMenuItem onSelect={() => file.current?.click()} disabled={importer.isPending}>
                <UploadIcon />
                Import .pls or .txt
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <a href={voiceApi.exportUrl(dict, "pls")} download="pronunciations.pls">
                  <DownloadIcon />
                  Export as PLS
                </a>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <a href={voiceApi.exportUrl(dict, "txt")} download="pronunciations.txt">
                  <DownloadIcon />
                  Export as TXT
                </a>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        }
      >
        <input
          ref={file}
          type="file"
          accept=".pls,.xml,.txt,text/plain,application/pls+xml"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) importer.mutate(f);
            e.target.value = "";
          }}
        />
        {rules.isError ? (
          <p role="alert" className="text-destructive text-sm">
            Could not load the rules: {errorMessage(rules.error)}
          </p>
        ) : null}
        {list.length === 0 ? rules.isSuccess && (
          <p className="text-muted-foreground text-sm">
            No rules yet
          </p>
        ) : (
          <ul className="divide-border/60 -my-1 divide-y" aria-label="Pronunciation rules">
            {list.map((r, i) => (
              <RuleRow
                key={r.id}
                rule={r}
                first={i === 0}
                last={i === list.length - 1}
                onMove={(by) => move(i, by)}
                onSave={(patch) => update.mutate({ id: r.id, patch })}
                onDelete={() => remove.mutate(r.id)}
                onPlay={() => play(r.id, { rule_id: r.id })}
                playIcon={playIcon(r.id)}
              />
            ))}
          </ul>
        )}

        <form
          className="space-y-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            if (draft.term.trim() && draft.replacement.trim()) create.mutate(draft);
          }}
        >
          <div className="text-muted-foreground focus-within:text-foreground flex items-center gap-2">
            <PlusIcon className="size-4 shrink-0" aria-hidden="true" />
            <input
              className="placeholder:text-muted-foreground h-7 min-w-0 flex-1 bg-transparent text-sm outline-none"
              placeholder="Add a word or name"
              aria-label="Term"
              value={draft.term}
              onChange={(e) => setDraft({ ...draft, term: e.target.value })}
            />
          </div>
          {draft.term.trim() ? (
            <div className="flex items-center gap-1.5 pl-6">
              <Input
                className="h-8 min-w-0 flex-1"
                placeholder={PLACEHOLDER[draft.kind ?? "alias"]}
                aria-label="Replacement"
                value={draft.replacement}
                onChange={(e) => setDraft({ ...draft, replacement: e.target.value })}
              />
              <KindSelect value={draft.kind ?? "alias"} onChange={(kind) => setDraft({ ...draft, kind })} />
              <Button
                size="icon-sm"
                variant="ghost"
                type="button"
                aria-label="Play the draft rule"
                disabled={!draft.replacement.trim()}
                onClick={() => play("draft", { draft })}
              >
                {playIcon("draft")}
              </Button>
              <Button size="sm" type="submit" disabled={!draft.replacement.trim() || create.isPending}>
                Add
              </Button>
            </div>
          ) : null}
        </form>
      </PanelSection>

      {showSuggest && scope === "book" ? (
        <PanelSection
          title="Names and unusual words in this book"
          action={
            <Button size="xs" variant="ghost" onClick={() => setShowSuggest(false)}>
              Hide
            </Button>
          }
        >
          {suggestions.isLoading ? <Loader2Icon className="text-muted-foreground size-4 animate-spin" /> : null}
          {suggestions.data?.length === 0 ? <p className="text-muted-foreground text-sm">Nothing new to suggest.</p> : null}
          <ul className="space-y-0.5">
            {suggestions.data?.slice(0, 30).map((s) => (
              <li key={s.term} className="flex items-center gap-2 text-sm">
                <span className="min-w-0 flex-1 truncate" title={s.example}>
                  {s.term}
                  <span className="readout text-muted-foreground ml-2">×{s.count}</span>
                </span>
                <Button size="xs" variant="ghost" onClick={() => setDraft({ term: s.term, kind: "alias", replacement: "" })}>
                  Add rule
                </Button>
              </li>
            ))}
          </ul>
        </PanelSection>
      ) : null}
    </div>
  );
}

function KindSelect({ value, onChange }: { value: PronunciationKind; onChange: (k: PronunciationKind) => void }) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as PronunciationKind)}>
      <SelectTrigger size="sm" className="h-8 w-20" aria-label="Rule type">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {(Object.keys(KIND_LABEL) as PronunciationKind[]).map((k) => (
          <SelectItem key={k} value={k}>
            {KIND_LABEL[k]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** One rule: the word, how to say it under it, play, and a menu for the rest
 *  (type, match options, order, delete). Both texts edit in place. */
function RuleRow(props: {
  rule: PronunciationRule;
  first: boolean;
  last: boolean;
  onMove: (by: -1 | 1) => void;
  onSave: (patch: Partial<RuleInput>) => void;
  onDelete: () => void;
  onPlay: () => void;
  playIcon: React.ReactNode;
}) {
  const r = props.rule;
  return (
    <li className="py-2.5">
      <div className="flex items-center gap-1">
        <input
          className="min-w-0 flex-1 bg-transparent text-sm font-medium outline-none"
          aria-label="Term"
          defaultValue={r.term}
          onBlur={(e) => e.target.value.trim() && e.target.value !== r.term && props.onSave({ term: e.target.value })}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        />
        {r.kind !== "alias" ? <span className="readout text-muted-foreground">{KIND_LABEL[r.kind]}</span> : null}
        <Button size="icon-sm" variant="ghost" aria-label={`Play ${r.term}`} title="Play" onClick={props.onPlay}>
          {props.playIcon}
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon-sm" variant="ghost" aria-label={`More for ${r.term}`} title="More">
              <MoreHorizontalIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            {(Object.keys(KIND_LABEL) as PronunciationKind[]).map((k) => (
              <DropdownMenuCheckboxItem key={k} checked={r.kind === k} onCheckedChange={() => props.onSave({ kind: k })}>
                {k === "alias" ? "Respelling" : KIND_LABEL[k]}
              </DropdownMenuCheckboxItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem checked={r.case_sensitive} onCheckedChange={(v) => props.onSave({ case_sensitive: v === true })}>
              Match case
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem checked={r.whole_word} onCheckedChange={(v) => props.onSave({ whole_word: v === true })}>
              Whole word only
            </DropdownMenuCheckboxItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled={props.first} onSelect={() => props.onMove(-1)}>
              <ArrowUpIcon />
              Move up
            </DropdownMenuItem>
            <DropdownMenuItem disabled={props.last} onSelect={() => props.onMove(1)}>
              <ArrowDownIcon />
              Move down
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onSelect={props.onDelete}>
              <Trash2Icon />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <input
        className="text-muted-foreground placeholder:text-muted-foreground/70 focus:text-foreground w-full bg-transparent text-sm outline-none"
        aria-label={`${r.term} replacement`}
        defaultValue={r.replacement}
        placeholder={PLACEHOLDER[r.kind]}
        onBlur={(e) => e.target.value.trim() && e.target.value !== r.replacement && props.onSave({ replacement: e.target.value })}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      />
    </li>
  );
}
