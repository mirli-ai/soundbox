// The pieces of the voice loop that decide what is said and when: markdown out of the voice (lib/speakable.mjs),
// sentence pieces (lib/llm.mjs), "are they finished?" (lib/endpoint.mjs) and what still fits the model (lib/history.mjs).
import assert from "node:assert/strict";
import { test } from "node:test";

import { looksUnfinished } from "../lib/endpoint.mjs";
import { approxTokens, fitHistory, isContextOverflow } from "../lib/history.mjs";
import { SentenceChunker } from "../lib/llm.mjs";
import { speakable } from "../lib/speakable.mjs";

test("speakable: markdown becomes plain words", () => {
  assert.equal(speakable("**Owls can see in the dark**"), "Owls can see in the dark.");
  assert.equal(speakable("1. **Owls** have *large* eyes"), "Owls have large eyes.");
  assert.equal(speakable("- They eat `mice`."), "They eat mice.");
  assert.equal(speakable("## Five facts about owls"), "Five facts about owls.");
  assert.equal(speakable("> A quote, really."), "A quote, really.");
  assert.equal(speakable("Read [the guide](https://mirli.app/docs/calls) first."), "Read the guide first.");
  assert.equal(speakable("It is at https://mirli.app/docs/calls?x=1 now."), "It is at mirli.app now.");
  assert.equal(speakable("| Owl | Size |"), "Owl, Size.");
  assert.equal(speakable("~~Wrong~~ Right, _really_ right."), "Wrong Right, really right.");
  assert.equal(speakable("That is 3 * 4."), "That is 3 times 4.");
  assert.equal(speakable("1. **Owls can see in the dark** –"), "Owls can see in the dark,");
});

test("speakable: nothing to say is nothing, and ordinary speech is left alone", () => {
  for (const s of ["---", "***", "```js", "|---|---|", "**", "  ", "1."]) assert.equal(speakable(s) === "" || s === "1.", true, s);
  assert.equal(speakable("---"), "");
  assert.equal(speakable("```"), "");
  assert.equal(speakable("| --- | :-: |"), "");
  assert.equal(speakable("Two plus two is four."), "Two plus two is four.");
  assert.equal(speakable("Is that snake_case, or not?"), "Is that snake_case, or not?");
  assert.equal(speakable("Ho ho ho!"), "Ho ho ho!");
  assert.equal(speakable("4."), "4.");
  assert.equal(speakable("It costs 3.50, I think"), "It costs 3.50, I think.");
});

function pieces(deltas) {
  const c = new SentenceChunker();
  const out = [];
  for (const d of deltas) out.push(...c.push(d));
  out.push(...c.flush());
  return out;
}

test("chunker: a line is a piece, and a list number stays with its item", () => {
  const list = "Here you go.\n\n1. **Owls can see in the dark**\n2. They have large eyes\n3. They eat mice";
  assert.deepEqual(pieces([list]).map(speakable).filter(Boolean), [
    "Here you go.", "Owls can see in the dark.", "They have large eyes.", "They eat mice.",
  ]);
  // Token by token, as a model sends it.
  assert.deepEqual(pieces(list.split(/(?<= )/)).map(speakable).filter(Boolean), [
    "Here you go.", "Owls can see in the dark.", "They have large eyes.", "They eat mice.",
  ]);
  // A number that is the whole answer is still said.
  assert.deepEqual(pieces(["4. ", "Anything else?"]).map(speakable), ["4.", "Anything else?"]);
  assert.deepEqual(pieces(["The answer is 4. ", "Anything else?"]), ["The answer is 4.", "Anything else?"]);
});

test("looksUnfinished: words that can't end a sentence buy the caller more time", () => {
  for (const s of ["I was thinking we could", "I was thinking we could.", "So I went to the", "And then, um", "It's kind of like", "Well I think that it is", "Let me see,", "I want to"]) {
    assert.equal(looksUnfinished(s), true, s);
  }
  for (const s of ["What is your name?", "Tell me a story about owls.", "Yes.", "No thanks", "I think so", "Stop", "", "How are you"]) {
    assert.equal(looksUnfinished(s), false, s);
  }
  assert.equal(looksUnfinished("Je pensais que nous pourrions and", "fr-FR"), false);
});

test("fitHistory: drops the oldest turns, starts on the caller, keeps the newest whatever it costs", () => {
  const turn = (i) => [{ role: "user", content: `question ${i} ${"x".repeat(90)}` }, { role: "assistant", content: `answer ${i} ${"y".repeat(90)}` }];
  const h = [...turn(1), ...turn(2), ...turn(3), { role: "user", content: "the new one" }];
  assert.equal(fitHistory(h, Infinity), h);
  const fit = fitHistory(h, 2 * approxTokens(h[0].content) + approxTokens("the new one") + 1);
  assert.deepEqual(fit.map((m) => m.content.slice(0, 10)), ["question 3", "answer 3 y", "the new on"]);
  assert.equal(fit[0].role, "user");
  const tight = fitHistory(h, 10);
  assert.equal(tight.length, 1);
  assert.equal(tight[0].content, "the new one");
  const huge = fitHistory([{ role: "user", content: "a".repeat(9000) + " the end" }], 100);
  assert.ok(huge[0].content.length <= 300 && huge[0].content.endsWith("the end"));
});

test("isContextOverflow: llama-server's and other endpoints' wording", () => {
  assert.equal(isContextOverflow(new Error('LLM HTTP 400: {"error":{"code":400,"message":"request (6256 tokens) exceeds the available context size (4096 tokens)","type":"exceed_context_size_error"}}')), true);
  assert.equal(isContextOverflow(new Error("LLM HTTP 400: This model's maximum context length is 8192 tokens")), true);
  assert.equal(isContextOverflow(new Error("LLM HTTP 401: bad key")), false);
});
