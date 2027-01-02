/**
 * List English still written straight into app components, so it can move to
 * `app/src/i18n/en/app/`.
 *
 *   npx tsx scripts/i18n-untranslated.ts app/src/routes/settings.tsx …
 *
 * A folder stands for everything in it. `--count` prints one line per file instead.
 *
 * A guide for a person, not a gate: it reports any literal with a word in it
 * that lands in JSX text, a text prop (`title`, `aria-label`, …), a text
 * field of an object (`label`, `description`, …), a toast, or a conditional
 * in JSX. Model names, units and file formats it reports are fine to leave.
 */

import { readFileSync, readdirSync, statSync } from "node:fs";
import ts from "typescript";

const PROPS = /^(title|label|aria-label|ariaLabel|alt|placeholder|searchPlaceholder|description|hint|empty|message|failure|undone|heading|tooltip|blurb|detail|body|note|text|summary|confirm|action|caption|name|unit)$/;
const word = /[A-Za-z]{2,}/;
const countOnly = process.argv.includes("--count");
let total = 0;

/** A folder stands for every component and helper in it. */
const files = (path: string): string[] =>
  statSync(path).isDirectory() ? readdirSync(path).flatMap((name) => files(`${path}/${name}`)) : /\.tsx?$/.test(path) ? [path] : [];

for (const file of process.argv.slice(2).filter((a) => a !== "--count").flatMap(files)) {
  const before = total;
  const source = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const report = (node: ts.Node, text: string) => {
    if (!word.test(text)) return;
    total++;
    if (!countOnly) console.log(`${file}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1}  ${text.replace(/\s+/g, " ").trim().slice(0, 110)}`);
  };
  const shown = (node: ts.Node): boolean => {
    for (let n = node.parent; n; n = n.parent) {
      if (ts.isJsxAttribute(n)) return PROPS.test(n.name.getText());
      if (ts.isPropertyAssignment(n)) return PROPS.test(n.name.getText().replace(/["']/g, ""));
      if (ts.isJsxExpression(n) && !ts.isJsxAttribute(n.parent)) return true;
      if (ts.isCallExpression(n)) return /^toast\b|^(reversible|undoable|onError|fail)\b/.test(n.expression.getText());
      if (ts.isReturnStatement(n) || ts.isArrowFunction(n)) return / /.test(node.getText());
      if (ts.isBinaryExpression(n) && /===|!==/.test(n.operatorToken.getText())) return false;
      if (ts.isElementAccessExpression(n) || ts.isImportDeclaration(n) || ts.isTypeNode(n)) return false;
    }
    return false;
  };
  const walk = (node: ts.Node) => {
    if (ts.isJsxText(node)) report(node, node.text);
    else if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      if (shown(node)) report(node, node.text);
    } else if (ts.isTemplateExpression(node) && shown(node)) report(node, node.getText());
    ts.forEachChild(node, walk);
  };
  walk(source);
  if (countOnly && total > before) console.log(`${total - before}\t${file}`);
}
console.log(`\n${total} to look at`);
