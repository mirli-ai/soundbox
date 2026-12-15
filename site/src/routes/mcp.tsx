/**
 * `/mcp` — the marketing entry point for the MCP server.
 *
 * This is not `/docs/mcp`. That page is the reference: every tool, every
 * argument, the stdio bridge, the telemetry export — written for somebody who
 * has already decided to connect and needs to know what the server accepts.
 * This page is for somebody who hasn't decided yet, and whose whole question is
 * "what is this and why would I point my agent at it". So it makes the argument
 * once (the audio, the model and the agent are all on your machine, so the
 * integration is a path instead of a payload), shows the one line of config,
 * lists the tools at a glance, and hands off to the reference for the detail.
 *
 * Everything factual here is sourced: the port from `server/src/config.ts`, the
 * tool list from `@/content/mcp/tools.ts`, the per-client setup from
 * `@/content/mcp/clients.ts`, the model licences from
 * `@/content/models/models.ts`. Nothing on this page should be a claim you
 * cannot follow back to one of those.
 *
 * Site-only, so no `AppTopNav` — the site's own `SiteHeader` wraps it.
 */

import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CheckIcon } from "@/lib/icons";

import { Button } from "@/components/ui/button";
import { SeoHead, faqJsonLd } from "@/components/seo-head";
import { C, CopyBlock, Disclosure, Note } from "@/components/docs-primitives";
import { SamplePlay } from "@/components/sample-play";
import { McpClientGuides, McpQuickConnect } from "@/components/mcp-clients";
import { mcpClients } from "@/content/mcp/clients";
import { MCP_TOOLS, MCP_TOOL_GROUPS } from "@/content/mcp/tools";
import { MODELS } from "@/content/models/models";
import type { CommercialUse } from "@/content/models/types";
import { useMessages } from "@/i18n/context";
import { fmt, rich } from "@/i18n/format";

const MCP_URL = "http://127.0.0.1:17494/mcp";

/** The ticks under the hero lede, in order; the words are in `mcp.hero.facts`. */
const HERO_FACTS = ["noKey", "free", "gpu", "paths"] as const;

/** The example request in the setup note. A prompt, so it stays in English. */
const EXAMPLE_PROMPT =
  "Generate a heavy wooden door slamming in a stone corridor, about 3 seconds, and put it in assets/audio/.";

/* Keyed by `CommercialUse`, which carries a fourth value the app's own
   `LicenseInfo` does not: "unknown" means nobody here has read a licence for
   these weights, and it must not render as a permissive default. See
   app/src/content/models/types.ts. */
const LICENSE_BADGE: Record<CommercialUse, string> = {
  yes: "bg-ok/10 text-ok",
  conditional: "bg-warn/10 text-warn",
  no: "bg-muted text-muted-foreground",
  unknown: "bg-muted text-muted-foreground",
};

/* Most of the catalog is opt-in extras. This is a marketing
   section, not the catalog: it shows the tier the app lists by default and
   sends the reader to /models for the rest. */
const LISTED_MODELS = MODELS.filter((model) => model.tier === "listed");

/** The questions, in order; the words are in `mcp.faq.items`. */
const FAQS = [
  "what",
  "clients",
  "key",
  "cost",
  "time",
  "commercial",
  "leaves",
  "ownAgent",
  "open",
] as const;

function useFaqs() {
  const items = useMessages().mcp.faq.items;
  return FAQS.map((key) => items[key]);
}

/* ------------------------------------------------------------------ parts */

/**
 * The worked example.
 *
 * The calls, arguments and result shape are the ones the tools actually use.
 * The chat stays in English on every language's page: it is a request typed
 * to an agent and the agent's reply, not page copy.
 */
function ExampleTranscript() {
  const t = useMessages().mcp.example;
  const calls: { tool: string; args?: string; result: string }[] = [
    {
      tool: "mirli.generate",
      args: 'prompt: "heavy wooden door slamming in a stone corridor", duration_s: 3',
      result: "C:\\Users\\you\\.soundbox\\sounds\\9f1c2ae4….wav",
    },
  ];
  return (
    <figure className="border-border/70 bg-card/40 space-y-5 rounded-2xl border p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <div className="bg-muted text-muted-foreground mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold">
          You
        </div>
        <p className="min-w-0 flex-1 pt-0.5 text-sm leading-relaxed">
          The vault door in level 2 has no sound. Make one and wire it up.
        </p>
      </div>

      <div className="flex items-start gap-3">
        <div className="bg-muted text-muted-foreground mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold">
          AI
        </div>
        <div className="min-w-0 flex-1 space-y-3">
          <p className="pt-0.5 text-sm leading-relaxed">
            I'll generate it locally and drop it into your assets folder.
          </p>
          <div className="space-y-2">
            {calls.map((call) => (
              <div
                key={call.tool}
                className="border-border/70 bg-muted/40 rounded-xl border px-3 py-2"
              >
                <p className="font-mono text-xs leading-relaxed [overflow-wrap:anywhere]">
                  <span className="text-primary">{call.tool}</span>
                  {call.args && <span className="text-muted-foreground"> {call.args}</span>}
                </p>
                <p className="text-muted-foreground mt-1 font-mono text-xs [overflow-wrap:anywhere]">
                  <span aria-hidden>→ </span>
                  {call.result}
                </p>
              </div>
            ))}
            <div className="border-border/70 bg-muted/40 rounded-xl border px-3 py-2">
              <p className="text-muted-foreground font-mono text-xs [overflow-wrap:anywhere]">
                cp C:\Users\you\.soundbox\sounds\9f1c2ae4….wav assets/audio/vault-door.wav
              </p>
            </div>
          </div>
          <p className="text-sm leading-relaxed">
            Done: <C>assets/audio/vault-door.wav</C>, 3 seconds, referenced from the door's
            interact handler.
          </p>
          <div className="border-border rounded-md border p-3">
            <p className="label-caps text-muted-foreground mb-2">
              {t.hear}
            </p>
            <SamplePlay id="door-heavy-vault" />
          </div>
        </div>
      </div>

      <figcaption className="text-muted-foreground border-border/70 border-t pt-3 text-xs leading-relaxed">
        {t.caption}
      </figcaption>
    </figure>
  );
}

/* ------------------------------------------------------------------- page */

export function McpPage() {
  const clients = useMemo(() => mcpClients(MCP_URL), []);
  const [client, setClient] = useState(clients[0].id);
  const t = useMessages().mcp;
  const taglines: Record<string, string> = useMessages().models.taglines;
  const faqs = useFaqs();

  /* `/mcp#setup-cursor` opens on Cursor, so a support answer can link
     straight to one client. Read after mount: the static HTML is Claude Code. */
  useEffect(() => {
    const pick = () => {
      const id = window.location.hash.match(/^#setup-(.+)$/)?.[1];
      if (id && clients.some((c) => c.id === id)) {
        setClient(id);
        document.getElementById("setup")?.scrollIntoView();
      }
    };
    pick();
    window.addEventListener("hashchange", pick);
    return () => window.removeEventListener("hashchange", pick);
  }, [clients]);

  return (
    <div className="text-foreground">
      <SeoHead
        title={t.seo.title}
        description={t.seo.description}
        path="/mcp"
        image="/og/mcp.jpg"
        imageAlt={t.seo.imageAlt}
        jsonLd={[faqJsonLd(faqs.map((f) => ({ question: f.question, answer: f.answer })))]}
      />

      {/* -------------------------------------------------------------- hero
          One screen tall, never more: the pitch on the left and the thing to
          copy on the right, so a visitor can connect without scrolling. */}
      <section className="mx-auto flex w-full max-w-6xl items-center px-4 py-10 lg:min-h-[calc(100svh-3.5rem)] lg:py-8">
        <div className="grid w-full min-w-0 items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-14">
          <div className="min-w-0">
            <p className="label-caps text-primary">{t.hero.eyebrow}</p>
            <h1 className="font-heading mt-3 text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
              {t.hero.title}
            </h1>
            <p className="text-muted-foreground mt-4 max-w-xl text-lg leading-relaxed text-pretty">
              {t.hero.lede}
            </p>
            <ul className="mt-6 grid max-w-md grid-cols-2 gap-x-4 gap-y-2 text-sm">
              {HERO_FACTS.map((fact) => (
                <li key={fact} className="flex items-center gap-2">
                  <CheckIcon className="text-primary size-4 shrink-0" />
                  {t.hero.facts[fact]}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-2">
              <Button asChild size="lg">
                <Link to="/download">{t.hero.download}</Link>
              </Button>
              <Button variant="outline" size="lg" asChild>
                <Link to="/docs/mcp">{t.hero.reference}</Link>
              </Button>
            </div>
          </div>

          <div className="min-w-0">
            <McpQuickConnect
              clients={clients}
              url={MCP_URL}
              value={client}
              onChange={setClient}
              guideHref="#setup"
            />
            <p className="text-muted-foreground mt-3 px-1 text-xs leading-relaxed">
              {rich(t.hero.running, { code: (text) => <C>{text}</C> })}
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-3xl px-4">
        {/* ----------------------------------------------------------- setup */}
        <section id="setup" className="scroll-mt-20 border-t pt-12">
          <h2 className="font-heading text-2xl font-semibold tracking-tight">
            {t.setup.title}
          </h2>
          <p className="text-muted-foreground mt-3 max-w-2xl leading-relaxed">
            {rich(t.setup.intro, {
              install: (text) => (
                <Link to="/docs/install" className="text-primary underline underline-offset-4">
                  {text}
                </Link>
              ),
            })}
          </p>
          <div className="mt-8">
            <McpClientGuides clients={clients} value={client} onChange={setClient} />
          </div>
          <div className="mt-8">
            <Note>{fmt(t.setup.then, { prompt: EXAMPLE_PROMPT })}</Note>
          </div>
        </section>

        {/* ------------------------------------------------------------ path */}
        <section className="mt-16 border-t pt-12">
          <h2 className="font-heading text-2xl font-semibold tracking-tight">
            {t.path.title}
          </h2>
          <p className="text-muted-foreground mt-3 leading-relaxed">
            {rich(t.path.body, { code: (text) => <C>{text}</C> })}
          </p>
          <div className="mt-4">
            <CopyBlock
              code={`ffmpeg -i /home/you/.soundbox/sounds/9f1c2ae4….wav assets/audio/vault-door.ogg`}
              label={t.path.copy}
            />
          </div>
          <p className="text-muted-foreground mt-4 leading-relaxed">
            {t.path.why}
          </p>
        </section>

        {/* --------------------------------------------------------- example */}
        <section className="mt-16 border-t pt-12">
          <h2 className="font-heading text-2xl font-semibold tracking-tight">{t.example.title}</h2>
          <p className="text-muted-foreground mt-3 max-w-2xl leading-relaxed">
            {t.example.intro}
          </p>
          <div className="mt-6">
            <ExampleTranscript />
          </div>
          <p className="text-muted-foreground mt-4 max-w-2xl leading-relaxed">
            {rich(t.example.longer, {
              post: (text) => (
                <Link to="/blog/bring-your-games-to-life" className="text-primary underline underline-offset-4">
                  {text}
                </Link>
              ),
            })}
          </p>
        </section>

        {/* ---------------------------------------------------------- skills */}
        <section className="mt-16 border-t pt-12">
          <h2 className="font-heading text-2xl font-semibold tracking-tight">{t.skills.title}</h2>
          <p className="text-muted-foreground mt-3 max-w-2xl leading-relaxed">
            {rich(t.skills.body, {
              code: (text) => <C>{text}</C>,
              docs: (text) => (
                <Link to="/docs/mcp-skills" className="text-primary underline underline-offset-4">
                  {text}
                </Link>
              ),
            })}
          </p>
        </section>

        {/* ----------------------------------------------------------- tools */}
        <section className="mt-16 border-t pt-12">
          <h2 className="font-heading text-2xl font-semibold tracking-tight">
            {t.tools.title}
          </h2>
          <p className="text-muted-foreground mt-3 max-w-2xl leading-relaxed">
            {rich(
              t.tools.intro,
              {
                reference: (text) => (
                  <Link to="/docs/mcp" className="text-primary underline underline-offset-4">
                    {text}
                  </Link>
                ),
              },
              { tools: MCP_TOOLS.length, groups: MCP_TOOL_GROUPS.length },
            )}
          </p>

          <div className="mt-8 space-y-10">
            {MCP_TOOL_GROUPS.map((group) => {
              const tools = MCP_TOOLS.filter((tool) => tool.group === group.id);
              if (tools.length === 0) return null;
              return (
                <div key={group.id}>
                  <h3 className="label-caps text-muted-foreground">
                    {t.tools.groups[group.id].title}
                  </h3>
                  <p className="text-muted-foreground mt-2 max-w-2xl text-sm leading-relaxed">
                    {t.tools.groups[group.id].intro}
                  </p>
                  <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                    {tools.map((tool) => (
                      <li
                        key={tool.name}
                        className="border-border/60 min-w-0 rounded-xl border p-4"
                      >
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                          <code className="font-mono text-xs font-medium break-all">
                            {tool.name}
                          </code>
                          {tool.slow && (
                            <span className="bg-warn/10 text-warn shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium">
                              {t.tools.slow}
                            </span>
                          )}
                          {tool.destructive && (
                            <span className="bg-destructive/10 text-destructive shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium">
                              {t.tools.destructive}
                            </span>
                          )}
                        </div>
                        <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                          {tool.blurb}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        {/* ---------------------------------------------------------- models */}
        <section className="mt-16 border-t pt-12">
          <h2 className="font-heading text-2xl font-semibold tracking-tight">
            {t.models.title}
          </h2>
          <p className="text-muted-foreground mt-3 max-w-2xl leading-relaxed">
            {rich(t.models.intro, { code: (text) => <C>{text}</C> })}
          </p>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {LISTED_MODELS.map((model) => (
              <li key={model.slug}>
                <Link
                  to={`/models/${model.slug}`}
                  className="border-border/60 hover:border-primary/50 hover:bg-card block h-full rounded-xl border p-4 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-heading text-sm font-semibold tracking-tight">
                      {model.name}
                    </h3>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${LICENSE_BADGE[model.license.commercial]}`}
                    >
                      {t.models.licence[model.license.commercial]}
                    </span>
                  </div>
                  <p className="text-muted-foreground mt-1 text-xs">
                    {model.vendor} · {model.license.name}
                  </p>
                  <p className="text-muted-foreground mt-3 text-sm leading-relaxed">
                    {taglines[model.slug] ?? model.tagline}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* ------------------------------------------------------------- faq */}
        <section className="mt-16 border-t pt-12 pb-20">
          <h2 className="font-heading text-2xl font-semibold tracking-tight">{t.faq.title}</h2>
          <div className="mt-6 divide-y rounded-2xl border">
            {faqs.map((faq) => (
              <Disclosure
                key={faq.question}
                className="px-1 py-1"
                summary={
                  <span className="font-heading text-sm font-semibold tracking-tight">
                    {faq.question}
                  </span>
                }
              >
                <p className="text-muted-foreground text-sm leading-relaxed">{faq.answer}</p>
              </Disclosure>
            ))}
          </div>

          <div className="mt-10 flex flex-wrap gap-2">
            <Button asChild>
              <a href="#setup">{t.faq.setup}</a>
            </Button>
            <Button variant="outline" asChild>
              <Link to="/docs/mcp">{t.faq.reference}</Link>
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
