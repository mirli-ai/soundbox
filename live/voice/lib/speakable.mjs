// What the voice actually says. A reply is written by an LLM, and LLMs write
// markdown whatever the persona asks: "**Owls**", "1. First", "# Facts",
// "[a link](https://…)". Read out as written that is "asterisk asterisk owls".
// `speakable` turns one piece of a reply (a sentence or a line, see
// SentenceChunker) into plain words; a piece with nothing to say comes back "".

const URL_RE = /\bhttps?:\/\/([^\s/)\]]+)[^\s)\]]*/gi;

/** @param {string} piece  @returns {string} */
export function speakable(piece) {
  let s = String(piece ?? "");
  // Line by line: headings, quotes, list markers, rules and table rows only mean something at a line's start.
  s = s
    .split(/\r?\n/)
    .map((line) => {
      let l = line;
      if (/^\s*(```|~~~)/.test(l)) return ""; // a code fence line (the code between is kept as words)
      if (/^\s*([-*_=]\s*){3,}$/.test(l)) return ""; // --- *** ___ rules, and === underlines
      if (/^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l)) return ""; // a table's |---|---| row
      l = l.replace(/^\s{0,3}#{1,6}\s+/, "").replace(/\s+#+\s*$/, ""); // # heading
      l = l.replace(/^(\s*>\s?)+/, ""); // > quote
      l = l.replace(/^\s*(?:[-*+•–]|\d{1,3}[.)])\s+(?=\S)/, ""); // - item, 1. item
      l = l.replace(/^\s*\[[ xX]\]\s+/, ""); // [ ] task
      if (/^\s*\|.*\|\s*$/.test(l)) l = l.replace(/^\s*\|/, "").replace(/\|\s*$/, "").replace(/\s*\|\s*/g, ", "); // | a | b |
      return l;
    })
    .join(" ");
  s = s.replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1"); // ![alt](src)
  s = s.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1"); // [text](url)
  s = s.replace(/\[([^\]]+)\]\[[^\]]*\]/g, "$1"); // [text][ref]
  s = s.replace(URL_RE, "$1"); // a bare address: say the site, not the path
  s = s.replace(/<\/?[a-z][^>]*>/gi, " "); // <br>, <b>
  s = s.replace(/(\d)\s*\*\s*(\d)/g, "$1 times $2");
  s = s.replace(/`+/g, "").replace(/~~/g, "");
  s = s.replace(/\*+/g, ""); // *emphasis* and **strong**
  s = s.replace(/(^|[^\p{L}\p{N}])_+(?=\S)/gu, "$1").replace(/(\S)_+(?=$|[^\p{L}\p{N}])/gu, "$1"); // _emphasis_, not snake_case
  s = s.replace(/\\([\\`*_{}[\]()#+\-.!>|])/g, "$1"); // \* escapes
  s = s.replace(/\s+/g, " ").trim();
  if (!/[\p{L}\p{N}]/u.test(s)) return "";
  s = s.replace(/\s*[-–—]+$/, ","); // a piece cut at a dash: a breath, not the word "dash"
  // A heading or a list item has no full stop; without one the voice runs it into the next line.
  if (!/[.!?…:;,]["')\]]*$/.test(s)) s += ".";
  return s;
}
