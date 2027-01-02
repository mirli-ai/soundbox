/**
 * Check every translation of the site's and the app's strings against the
 * English source. App strings a language has not reached yet show in English,
 * so there a missing key is a warning; on the site it is an error.
 *
 *   npx tsx scripts/i18n-check.ts          # all languages
 *   npx tsx scripts/i18n-check.ts es de    # some
 *
 * The typecheck already catches a missing or extra key. This catches what it
 * cannot see inside a string, which is where a translation usually breaks:
 *
 * - every `{placeholder}` the English has, and no others;
 * - the same `<tag>` markup (by name and count), so `rich` still finds its links;
 * - the same number of `backtick` code spans, which the developers page renders;
 * - arrays the same length as the English, so a table row keeps its cells;
 * - a plural (an object with `other`) with no form missing that the language uses.
 *
 * Warnings, not errors: a long string left identical to the English (often
 * fine for a name or a command, often a miss), and an em dash.
 *
 * Exits 1 on any error.
 */

import { existsSync } from "node:fs";

import { en } from "../app/src/i18n/en";
import { appAreas } from "../app/src/i18n/en/app";
import { LOCALES } from "../app/src/i18n/locales";

type Node = string | Node[] | { [key: string]: Node };

const wanted = process.argv.slice(2);
const locales = LOCALES.filter((l) => l.code !== "en" && (!wanted.length || wanted.includes(l.code)));

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");
const tags = (s: string) => [...s.matchAll(/<(\w+)>/g)].map((m) => m[1]).sort().join(",");
const ticks = (s: string) => (s.match(/`/g) ?? []).length;

function isPlural(node: Node): node is Record<string, string> {
  return typeof node === "object" && !Array.isArray(node) && typeof (node as Record<string, Node>).other === "string"
    && Object.keys(node).every((k) => ["zero", "one", "two", "few", "many", "other"].includes(k));
}

let errors = 0;
let warnings = 0;

for (const locale of locales) {
  const mod = (await import(`../app/src/i18n/${locale.code}/index.ts`)) as { messages: Node };
  const forms = new Set(new Intl.PluralRules(locale.tag).resolvedOptions().pluralCategories);
  const out: string[] = [];
  const err = (path: string, msg: string) => {
    errors++;
    out.push(`  ERROR ${path}: ${msg}`);
  };
  const warn = (path: string, msg: string) => {
    warnings++;
    out.push(`  warn  ${path}: ${msg}`);
  };

  const walk = (src: Node, tr: Node | undefined, path: string) => {
    if (tr === undefined) return path.startsWith("app.") ? warn(path, "missing, shows in English") : err(path, "missing");
    if (typeof src === "string") {
      if (typeof tr !== "string") return err(path, "should be a string");
      if (placeholders(src) !== placeholders(tr))
        err(path, `placeholders {${placeholders(src)}} became {${placeholders(tr)}}`);
      if (tags(src) !== tags(tr)) err(path, `tags <${tags(src)}> became <${tags(tr)}>`);
      if (ticks(src) !== ticks(tr)) err(path, `${ticks(src)} backticks became ${ticks(tr)}`);
      if (src === tr && src.length > 30 && /[a-z]{4} [a-z]{4}/.test(src)) warn(path, "same as the English");
      if (tr.includes("—")) warn(path, "em dash");
      return;
    }
    if (Array.isArray(src)) {
      if (!Array.isArray(tr)) return err(path, "should be an array");
      // The app's one list is its joke loading words, which each language makes up.
      if (path.startsWith("app.")) return;
      if (src.length !== tr.length) err(path, `array of ${src.length} became ${tr.length}`);
      src.forEach((item, i) => walk(item, tr[i], `${path}[${i}]`));
      return;
    }
    if (typeof tr !== "object" || Array.isArray(tr)) return err(path, "should be an object");
    if (isPlural(src)) {
      if (!isPlural(tr as Node)) return err(path, "should be a plural");
      // Spanish, French and Portuguese "many" is for millions ("1 millón de"),
      // which no count on the site reaches.
      const skip = new Set(["other", "zero", ...(["es", "fr", "pt-br"].includes(locale.code) ? ["many"] : [])]);
      for (const form of forms) {
        if (!skip.has(form) && !(form in tr)) warn(path, `no "${form}" form (falls back to other)`);
      }
      // English writes "One of the {total}" and "{count} of the {total}", so a
      // form may use any placeholder some English form uses, and no other.
      const names = (text: string) => placeholders(text).split(",").filter(Boolean);
      const allowed = new Set(Object.values(src).flatMap(names));
      // A form that stands for one number ("One sound") may leave out {count}.
      const needed = (form: string) =>
        names(src.other).filter((p) => p !== "count" || !["zero", "one", "two"].includes(form));
      for (const [form, text] of Object.entries(tr as Record<string, string>)) {
        const used = names(text);
        const extra = used.filter((p) => !allowed.has(p));
        if (extra.length) err(`${path}.${form}`, `placeholders {${extra.join(",")}} are not in the English`);
        const dropped = needed(form).filter((p) => !used.includes(p));
        if (dropped.length) err(`${path}.${form}`, `placeholders {${dropped.join(",")}} are missing`);
      }
      return;
    }
    for (const key of Object.keys(src)) walk(src[key], (tr as Record<string, Node>)[key], path ? `${path}.${key}` : key);
  };

  if ((mod.messages as unknown) === en) out.push("  the site is not translated yet (still the English placeholder)");
  else walk(en as unknown as Node, mod.messages, "");

  if (existsSync(new URL(`../app/src/i18n/${locale.code}/app/index.ts`, import.meta.url))) {
    const { app } = (await import(`../app/src/i18n/${locale.code}/app/index.ts`)) as { app: Record<string, Node> };
    for (const area of appAreas) walk(area.en as unknown as Node, app[area.name], `app.${area.name}`);
  }
  console.log(`${locale.code}: ${out.length ? "" : "ok"}`);
  for (const line of out) console.log(line);
}

console.log(`\n${errors} error(s), ${warnings} warning(s)`);
process.exit(errors ? 1 : 0);
