/** What the chat sends back to the model as history, whatever language the app is in. */
import { describe, expect, it } from "vitest";

import zh from "../../app/src/i18n/zh-cn/app/assistant";
import { replyOr, threadForServer, type StockReply } from "../../app/src/lib/assistant-store";

describe("replyOr", () => {
  it("keeps the planner's own words", () => {
    expect(replyOr("Muted the drums.", "done")).toEqual({ content: "Muted the drums." });
  });

  it.each<StockReply>(["wouldDo", "wouldDelete", "ready", "done"])("stores %s in English for the model", (stock) => {
    const said = replyOr("", stock);
    expect(said.stock).toBe(stock);
    const sent = threadForServer([{ id: "1", role: "assistant", ...said }]);
    expect(sent).toEqual([{ role: "assistant", content: said.content }]);
    expect(said.content).toMatch(/^[\x20-\x7e\u2014]+$/);
    expect(zh.chat?.[stock]).not.toBe(said.content);
  });
});
