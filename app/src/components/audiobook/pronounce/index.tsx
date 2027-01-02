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
import { count, getText, useText } from "@/i18n/app";
import { audiobookText } from "@/i18n/en/app/audiobook";
import { sharedText } from "@/i18n/en/app/shared";
import { fmt } from "@/i18n/format";
import { errorMessage } from "@/lib/api";
import { abk } from "@/lib/audiobook-queries";
import type { PronunciationKind, PronunciationRule } from "@/lib/audiobook-types";
import { cn } from "@/lib/utils";

const KINDS: PronunciationKind[] = ["alias", "ipa", "cmu"];
/** IPA and CMU are the names of alphabets, the same in every language. */
const kindLabel = (kind: PronunciationKind): string =>
  kind === "alias" ? getText(audiobookText).pronounce.alias : kind === "ipa" ? "IPA" : "CMU";

export function PronunciationPanel({ bookId }: { bookId: string | null }) {
  const t = useText(audiobookText).pronounce;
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
      toast.message(count(t.stale, stale));
    }
  };
  const fail =
    (what: "addFailed" | "saveFailed" | "deleteFailed" | "reorderFailed" | "importFailed") =>
    (e: unknown) =>
      toast.error(fmt(getText(audiobookText).pronounce[what], { error: errorMessage(e) }));

  const create = useMutation({
    mutationFn: (r: RuleInput) => voiceApi.createRule(dict, r),
    onSuccess: (r) => {
      setDraft({ term: "", kind: draft.kind, replacement: "" });
      changed(r.stale);
    },
    onError: fail("addFailed"),
  });
  const update = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<RuleInput> }) => voiceApi.updateRule(dict, id, patch),
    onSuccess: (r) => changed(r.stale),
    onError: fail("saveFailed"),
  });
  const remove = useMutation({
    mutationFn: (id: string) => voiceApi.deleteRule(dict, id),
    onSuccess: (r) => changed(r.stale),
    onError: fail("deleteFailed"),
  });
  const reorder = useMutation({
    mutationFn: (ids: string[]) => voiceApi.reorderRules(dict, ids),
    onSuccess: () => changed(0),
    onError: fail("reorderFailed"),
  });
  const importer = useMutation({
    mutationFn: (f: File) => voiceApi.importRules(dict, f),
    onSuccess: (r) => {
      changed(r.stale);
      toast.success(count(t.imported, r.added + r.updated, { added: r.added, updated: r.updated }), {
        description: r.warnings.slice(0, 3).join(" ") || undefined,
      });
    },
    onError: fail("importFailed"),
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
                  {s === "book" ? t.thisBook : t.allSpeech}
                </button>
              ))}
            </span>
          ) : (
            t.rulesTitle
          )
        }
        action={
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="icon-xs" variant="ghost" aria-label={t.moreForDictionary} title={t.more}>
                <MoreHorizontalIcon />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              {scope === "book" ? (
                <DropdownMenuItem onSelect={() => setShowSuggest(true)}>
                  <SparklesIcon />
                  {t.suggestTerms}
                </DropdownMenuItem>
              ) : null}
              <DropdownMenuItem onSelect={() => file.current?.click()} disabled={importer.isPending}>
                <UploadIcon />
                {t.import}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <a href={voiceApi.exportUrl(dict, "pls")} download="pronunciations.pls">
                  <DownloadIcon />
                  {t.exportPls}
                </a>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <a href={voiceApi.exportUrl(dict, "txt")} download="pronunciations.txt">
                  <DownloadIcon />
                  {t.exportTxt}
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
            {fmt(t.loadFailed, { error: errorMessage(rules.error) })}
          </p>
        ) : null}
        {list.length === 0 ? rules.isSuccess && (
          <p className="text-muted-foreground text-sm">
            {t.empty}
          </p>
        ) : (
          <ul className="divide-border/60 -my-1 divide-y" aria-label={t.rules}>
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
              placeholder={t.addWord}
              aria-label={t.term}
              value={draft.term}
              onChange={(e) => setDraft({ ...draft, term: e.target.value })}
            />
          </div>
          {draft.term.trim() ? (
            <div className="flex items-center gap-1.5 pl-6">
              <Input
                className="h-8 min-w-0 flex-1"
                placeholder={t.placeholders[draft.kind ?? "alias"]}
                aria-label={t.replacement}
                value={draft.replacement}
                onChange={(e) => setDraft({ ...draft, replacement: e.target.value })}
              />
              <KindSelect value={draft.kind ?? "alias"} onChange={(kind) => setDraft({ ...draft, kind })} />
              <Button
                size="icon-sm"
                variant="ghost"
                type="button"
                aria-label={t.playDraft}
                disabled={!draft.replacement.trim()}
                onClick={() => play("draft", { draft })}
              >
                {playIcon("draft")}
              </Button>
              <Button size="sm" type="submit" disabled={!draft.replacement.trim() || create.isPending}>
                {t.add}
              </Button>
            </div>
          ) : null}
        </form>
      </PanelSection>

      {showSuggest && scope === "book" ? (
        <PanelSection
          title={t.unusualWords}
          action={
            <Button size="xs" variant="ghost" onClick={() => setShowSuggest(false)}>
              {t.hide}
            </Button>
          }
        >
          {suggestions.isLoading ? <Loader2Icon className="text-muted-foreground size-4 animate-spin" /> : null}
          {suggestions.data?.length === 0 ? <p className="text-muted-foreground text-sm">{t.nothingNew}</p> : null}
          <ul className="space-y-0.5">
            {suggestions.data?.slice(0, 30).map((s) => (
              <li key={s.term} className="flex items-center gap-2 text-sm">
                <span className="min-w-0 flex-1 truncate" title={s.example}>
                  {s.term}
                  <span className="readout text-muted-foreground ml-2">×{s.count}</span>
                </span>
                <Button size="xs" variant="ghost" onClick={() => setDraft({ term: s.term, kind: "alias", replacement: "" })}>
                  {t.addRule}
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
  const t = useText(audiobookText).pronounce;
  return (
    <Select value={value} onValueChange={(v) => onChange(v as PronunciationKind)}>
      <SelectTrigger size="sm" className="h-8 w-20" aria-label={t.ruleType}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {KINDS.map((k) => (
          <SelectItem key={k} value={k}>
            {kindLabel(k)}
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
  const t = useText(audiobookText).pronounce;
  const r = props.rule;
  return (
    <li className="py-2.5">
      <div className="flex items-center gap-1">
        <input
          className="min-w-0 flex-1 bg-transparent text-sm font-medium outline-none"
          aria-label={t.term}
          defaultValue={r.term}
          onBlur={(e) => e.target.value.trim() && e.target.value !== r.term && props.onSave({ term: e.target.value })}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        />
        {r.kind !== "alias" ? <span className="readout text-muted-foreground">{kindLabel(r.kind)}</span> : null}
        <Button size="icon-sm" variant="ghost" aria-label={fmt(t.play, { term: r.term })} title={t.playHint} onClick={props.onPlay}>
          {props.playIcon}
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon-sm" variant="ghost" aria-label={fmt(t.moreFor, { term: r.term })} title={t.more}>
              <MoreHorizontalIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            {KINDS.map((k) => (
              <DropdownMenuCheckboxItem key={k} checked={r.kind === k} onCheckedChange={() => props.onSave({ kind: k })}>
                {k === "alias" ? t.respelling : kindLabel(k)}
              </DropdownMenuCheckboxItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem checked={r.case_sensitive} onCheckedChange={(v) => props.onSave({ case_sensitive: v === true })}>
              {t.matchCase}
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem checked={r.whole_word} onCheckedChange={(v) => props.onSave({ whole_word: v === true })}>
              {t.wholeWord}
            </DropdownMenuCheckboxItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled={props.first} onSelect={() => props.onMove(-1)}>
              <ArrowUpIcon />
              {t.moveUp}
            </DropdownMenuItem>
            <DropdownMenuItem disabled={props.last} onSelect={() => props.onMove(1)}>
              <ArrowDownIcon />
              {t.moveDown}
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onSelect={props.onDelete}>
              <Trash2Icon />
              {getText(sharedText).delete}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <input
        className="text-muted-foreground placeholder:text-muted-foreground/70 focus:text-foreground w-full bg-transparent text-sm outline-none"
        aria-label={fmt(t.replacementOf, { term: r.term })}
        defaultValue={r.replacement}
        placeholder={t.placeholders[r.kind]}
        onBlur={(e) => e.target.value.trim() && e.target.value !== r.replacement && props.onSave({ replacement: e.target.value })}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      />
    </li>
  );
}
