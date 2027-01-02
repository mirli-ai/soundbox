/**
 * An agent turn's tool calls, as a `ProposalCard`.
 *
 * The calls are MCP tool calls (see `server/src/llm/agent.ts`). Reading
 * ones run as soon as the card appears, since they change nothing. The rest
 * wait: Accept runs them in order through `POST /api/agent/run`, one at a
 * time, and stops at the first that fails, because a later step usually
 * builds on an earlier one. Undo runs each step's inverse, newest first, for
 * the steps that have one; the card names the ones that don't.
 */

import { useEffect, useRef } from "react";

import { ProposalCard, type ProposalItem, type ProposalRisk, type ProposalStatus } from "@/components/proposal-card";
import { api, errorMessage, type AgentCall } from "@/lib/api";
import { useAgentScope } from "@/lib/agent-scope";
import { useAssistantStore, type AgentProposal, type AgentStepStatus } from "@/lib/assistant-store";
import { count, getText, useText } from "@/i18n/app";
import { assistantText } from "@/i18n/en/app/assistant";
import { fmt } from "@/i18n/format";

/** Arguments that are the open book or its chapter's story: saying them
 *  again on every row is noise. */
const CONTEXT_ARGS = new Set(["book_id", "story_id"]);

/** What a tool does, in the words of someone using the app. */
function toolLabel(tool: string): string {
  const words: Record<string, string> = getText(assistantText).agent.tools;
  return words[tool.replace(/^mirli\./, "")] ?? humanize(tool);
}

function argLabel(key: string): string {
  const words: Record<string, string> = getText(assistantText).agent.args;
  const name = key.replace(/_id(s?)$/, "$1");
  return words[name] ?? name.replace(/_/g, " ");
}

function humanize(tool: string): string {
  const words = tool.replace(/^(mirli|soundbox)\./, "").replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function short(value: unknown, nameOf: (id: string) => string | undefined): string {
  const text = getText(assistantText);
  const t = text.agent;
  if (typeof value === "string") {
    const named = nameOf(value);
    if (named) return named;
    return value.length > 80 ? `“${value.slice(0, 79)}…”` : value.includes(" ") ? `“${value}”` : value;
  }
  if (Array.isArray(value)) {
    const parts = value.slice(0, 3).map((v) => short(v, nameOf));
    const list = parts.join(text.listSeparator);
    return value.length > 3 ? fmt(t.andMore, { list, number: value.length - 3 }) : list;
  }
  if (value === null) return t.none;
  if (typeof value === "boolean") return value ? t.yes : t.no;
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export function describeCall(call: AgentCall, nameOf: (id: string) => string | undefined = () => undefined) {
  const label = toolLabel(call.tool);
  const detail = Object.entries(call.arguments)
    .filter(([key]) => !CONTEXT_ARGS.has(key))
    .map(([key, value]) => fmt(getText(assistantText).agent.argument, { name: argLabel(key), value: short(value, nameOf) }))
    .join(" · ");
  return { label, detail };
}

/** A line on what a run returned, when it says something worth seeing. */
function noteFor(result: unknown): string | null {
  if (!result || typeof result !== "object") return null;
  const r = result as Record<string, unknown>;
  if (typeof r.note === "string") return r.note;
  if (typeof r.message === "string") return r.message;
  return null;
}

function overall(steps: AgentProposal["steps"]): ProposalStatus {
  const live = steps.filter((s) => s.risk !== "read");
  const all = live.length ? live : steps;
  if (all.some((s) => s.status === "applying")) return "applying";
  if (all.some((s) => s.status === "proposed")) return "proposed";
  if (all.some((s) => s.status === "failed")) return "failed";
  if (all.every((s) => s.status === "rejected")) return "rejected";
  if (all.every((s) => s.status === "undone" || s.status === "rejected")) return "undone";
  return "applied";
}

export function AgentProposalCard({
  threadKey,
  messageId,
  proposal,
  onTweak,
}: {
  threadKey: string;
  messageId: string;
  proposal: AgentProposal;
  /** Put the instruction back in the composer. */
  onTweak: (instruction: string) => void;
}) {
  const text = useText(assistantText);
  const t = text.agent;
  const update = useAssistantStore((s) => s.updateProposal);
  const scope = useAgentScope((s) => s.scope);
  const nameOf = scope?.nameOf ?? (() => undefined);
  const busy = useRef(false);

  const setStep = (id: string, patch: Partial<AgentProposal["steps"][number]>) =>
    update(threadKey, messageId, (p) => ({
      ...p,
      steps: p.steps.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));

  /** Run these steps in order; stop at the first failure. */
  const run = async (ids: string[]) => {
    if (busy.current) return;
    busy.current = true;
    try {
      for (const id of ids) {
        const step = useAssistantStore
          .getState()
          .threads[threadKey]?.messages.find((m) => m.id === messageId)
          ?.proposal?.steps.find((s) => s.id === id);
        if (!step || step.status !== "proposed") continue;
        setStep(id, { status: "applying" });
        try {
          const res = await api.agentRun(step.call);
          setStep(id, { status: "applied", undo: res.undo, note: noteFor(res.result) });
        } catch (err) {
          setStep(id, { status: "failed", note: errorMessage(err) });
          break;
        }
      }
    } finally {
      busy.current = false;
      useAgentScope.getState().scope?.changed();
    }
  };

  /** Undo the applied steps that can be, newest first. */
  const undo = async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const done = [...proposal.steps].reverse().filter((s) => s.status === "applied" && s.undo?.length);
      for (const step of done) {
        try {
          for (const call of step.undo!) await api.agentRun(call);
          setStep(step.id, { status: "undone", note: null });
        } catch (err) {
          setStep(step.id, { note: fmt(getText(assistantText).agent.undoFailed, { error: errorMessage(err) }) });
          break;
        }
      }
    } finally {
      busy.current = false;
      useAgentScope.getState().scope?.changed();
    }
  };

  // Reading changes nothing, so it doesn't wait for a click.
  const reads = proposal.steps.filter((s) => s.risk === "read" && s.status === "proposed").map((s) => s.id);
  const readKey = reads.join(",");
  useEffect(() => {
    if (readKey) void run(readKey.split(","));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per new set of reads
  }, [readKey]);

  const status = overall(proposal.steps);
  const pending = proposal.steps.filter((s) => s.status === "proposed" && s.risk !== "read");
  const risk: ProposalRisk = pending.some((s) => s.risk === "destructive")
    ? "destructive"
    : pending.some((s) => s.risk === "costly")
      ? "costly"
      : "safe";
  const undoable = proposal.steps.filter((s) => s.status === "applied" && s.undo?.length);
  const stuck = proposal.steps.filter((s) => s.status === "applied" && !s.undo?.length && s.risk !== "read");

  const items: ProposalItem[] = proposal.steps.map((s) => {
    const { label, detail } = describeCall(s.call, nameOf);
    return {
      id: s.id,
      label,
      detail: s.note ? (detail ? `${detail} · ${s.note}` : s.note) : detail,
      status: s.status as ProposalStatus,
      tone: s.risk === "destructive" ? "destructive" : s.risk === "read" ? "muted" : "default",
      badge: s.risk === "costly" ? t.makesAudio : s.risk === "destructive" ? t.deletes : undefined,
    };
  });
  if (proposal.dropped.length) {
    items.push({
      id: "dropped",
      label: count(t.leftOut, proposal.dropped.length),
      detail: proposal.dropped.map((d) => fmt(t.argument, { name: humanize(d.tool), value: d.reason })).join(" · "),
      tone: "muted",
      status: "rejected" as AgentStepStatus,
    });
  }

  return (
    <ProposalCard
      status={status}
      risk={risk}
      items={items}
      receipt={t.receipt}
      acceptLabel={pending.length > 1 ? fmt(text.proposal.acceptAllCount, { number: pending.length }) : text.proposal.accept}
      onAccept={scope ? () => void run(pending.map((s) => s.id)) : null}
      waitingNote={t.closed}
      onReject={() => pending.forEach((s) => setStep(s.id, { status: "rejected" }))}
      onTweak={() => onTweak(proposal.instruction)}
      onAcceptItem={(id) => void run([id])}
      onRejectItem={(id) => setStep(id, { status: "rejected" })}
      onUndo={undoable.length ? () => void undo() : null}
      undoNote={
        stuck.length
          ? fmt(t.cannotUndo, { steps: stuck.map((s) => toolLabel(s.call.tool)).join(text.listSeparator) })
          : undefined
      }
    />
  );
}
