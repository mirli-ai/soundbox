/**
 * Joining the Mirli Cloud waitlist from the app: the server posts the
 * waitlist's own form and reads where it redirects.
 */

import { createServer, type Server } from "node:http";
import { mkdtemp } from "node:fs/promises";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { buildApp } from "../src/app.js";
import { answerCloudSurvey, joinCloudWaitlist, WaitlistUnreachable } from "../src/cloudWaitlist.js";
import { Config } from "../src/config.js";

const URL_ = "https://cloud.example.test/waitlist";
const TOKEN = "Zk3-q8_TtXo1b2c3d4e5f6g7h8i9j0kL";

function redirectTo(location: string) {
  return vi.fn(async () => new Response(null, { status: 303, headers: { location } }));
}

describe("joinCloudWaitlist", () => {
  it("posts the email as the form would, from the form's own origin", async () => {
    const fetchFn = redirectTo("/?s=joined");
    await expect(joinCloudWaitlist("me@example.com", { url: URL_, fetch: fetchFn as unknown as typeof fetch })).resolves.toEqual({
      state: "joined",
      surveyToken: null,
    });
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(URL_);
    expect(init.method).toBe("POST");
    expect(init.redirect).toBe("manual");
    expect((init.headers as Record<string, string>).origin).toBe("https://cloud.example.test");
    const body = new URLSearchParams(String(init.body));
    expect(body.get("email")).toBe("me@example.com");
    // The honeypot goes empty, so the waitlist treats this as a person.
    expect(body.get("website")).toBe("");
  });

  it("passes on invalid and busy", async () => {
    for (const s of ["invalid", "busy"] as const) {
      const fetchFn = redirectTo(`https://cloud.example.test/?s=${s}`);
      await expect(joinCloudWaitlist("x", { url: URL_, fetch: fetchFn as unknown as typeof fetch })).resolves.toEqual({
        state: s,
        surveyToken: null,
      });
    }
  });

  it("reads the survey token from a joined redirect, and ignores one that isn't a token", async () => {
    const join = (location: string) =>
      joinCloudWaitlist("me@example.com", { url: URL_, fetch: redirectTo(location) as unknown as typeof fetch });
    await expect(join(`/?s=joined&t=${TOKEN}`)).resolves.toEqual({ state: "joined", surveyToken: TOKEN });
    await expect(join(`https://cloud.example.test/?s=joined&src=nav&t=${TOKEN}`)).resolves.toEqual({
      state: "joined",
      surveyToken: TOKEN,
    });
    for (const bad of ["short", "a".repeat(129), "has space in it 123", "semi;colon;semi;colon", "<script>alert(1)</script>", ""]) {
      await expect(join(`/?s=joined&t=${encodeURIComponent(bad)}`)).resolves.toEqual({ state: "joined", surveyToken: null });
    }
    // A token only means something after a join.
    await expect(join(`/?s=invalid&t=${TOKEN}`)).resolves.toEqual({ state: "invalid", surveyToken: null });
  });

  it("says it could not reach the waitlist when offline or answered oddly", async () => {
    const offline = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    await expect(
      joinCloudWaitlist("me@example.com", { url: URL_, fetch: offline as unknown as typeof fetch }),
    ).rejects.toBeInstanceOf(WaitlistUnreachable);
    const forbidden = vi.fn(async () => new Response("Forbidden", { status: 403 }));
    await expect(
      joinCloudWaitlist("me@example.com", { url: URL_, fetch: forbidden as unknown as typeof fetch }),
    ).rejects.toBeInstanceOf(WaitlistUnreachable);
  });
});

describe("answerCloudSurvey", () => {
  it("posts the token, the picked answers and an empty honeypot to <waitlist>/survey", async () => {
    const fetchFn = redirectTo("/?s=thanks");
    await expect(
      answerCloudSurvey(TOKEN, { use: "sfx", gpu: "unsure" }, { url: URL_, fetch: fetchFn as unknown as typeof fetch }),
    ).resolves.toBe("thanks");
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://cloud.example.test/waitlist/survey");
    expect(init.method).toBe("POST");
    expect(init.redirect).toBe("manual");
    expect((init.headers as Record<string, string>).origin).toBe("https://cloud.example.test");
    const body = new URLSearchParams(String(init.body));
    expect(Object.fromEntries(body)).toEqual({ t: TOKEN, use: "sfx", gpu: "unsure", website: "" });
  });

  it("drops questions and values the survey doesn't have", async () => {
    const fetchFn = redirectTo("/?s=thanks");
    const answers = { use: "everything", made_for: "games", gpu: 3, heard: "friend", email: "me@example.com", website: "x" };
    await answerCloudSurvey(TOKEN, answers as never, { url: URL_, fetch: fetchFn as unknown as typeof fetch });
    const body = new URLSearchParams(String((fetchFn.mock.calls[0] as unknown as [string, RequestInit])[1].body));
    expect(Object.fromEntries(body)).toEqual({ t: TOKEN, made_for: "games", heard: "friend", website: "" });
  });

  it("passes on expired, and never posts a token that isn't one", async () => {
    const expired = redirectTo("https://cloud.example.test/?s=expired");
    await expect(answerCloudSurvey(TOKEN, { use: "mix" }, { url: URL_, fetch: expired as unknown as typeof fetch })).resolves.toBe(
      "expired",
    );
    const unused = redirectTo("/?s=thanks");
    await expect(
      answerCloudSurvey("not a token", { use: "mix" }, { url: URL_, fetch: unused as unknown as typeof fetch }),
    ).resolves.toBe("expired");
    expect(unused).not.toHaveBeenCalled();
  });

  it("says it could not reach the waitlist when offline or answered oddly", async () => {
    const offline = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    await expect(
      answerCloudSurvey(TOKEN, { use: "mix" }, { url: URL_, fetch: offline as unknown as typeof fetch }),
    ).rejects.toBeInstanceOf(WaitlistUnreachable);
    // Today's waitlist has no /survey: it sends everything unknown to the landing page.
    const landing = redirectTo("/");
    await expect(
      answerCloudSurvey(TOKEN, { use: "mix" }, { url: URL_, fetch: landing as unknown as typeof fetch }),
    ).rejects.toBeInstanceOf(WaitlistUnreachable);
  });
});

describe("POST /api/cloud/waitlist", () => {
  let app: FastifyInstance;
  let waitlist: Server;
  let answer = "joined";
  let posted: { path?: string; origin?: string; body: string }[] = [];

  beforeEach(async () => {
    posted = [];
    waitlist = createServer((req, res) => {
      let body = "";
      req.on("data", (c) => (body += c));
      req.on("end", () => {
        posted.push({ path: req.url, origin: req.headers.origin, body });
        res.writeHead(303, { location: `/?s=${answer}` }).end();
      });
    });
    await new Promise<void>((r) => waitlist.listen(0, "127.0.0.1", r));
    const { port } = waitlist.address() as AddressInfo;
    process.env.MIRLI_CLOUD_WAITLIST_URL = `http://127.0.0.1:${port}/waitlist`;
    app = buildApp(new Config(await mkdtemp(join(tmpdir(), "soundbox-cloud-"))), { serveUi: false });
    await app.ready();
  });
  afterEach(async () => {
    delete process.env.MIRLI_CLOUD_WAITLIST_URL;
    await app.close();
    await new Promise((r) => waitlist.close(r));
  });

  it("joins and reports it", async () => {
    answer = "joined";
    const res = await app.inject({ method: "POST", url: "/api/cloud/waitlist", payload: { email: " me@example.com " } });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: "joined", survey_token: null });
    expect(posted).toHaveLength(1);
    expect(new URLSearchParams(posted[0].body).get("email")).toBe("me@example.com");
    expect(posted[0].origin).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
  });

  it("turns the waitlist's answers into errors the dialog can show", async () => {
    answer = "invalid";
    const bad = await app.inject({ method: "POST", url: "/api/cloud/waitlist", payload: { email: "nope@x" } });
    expect(bad.statusCode).toBe(400);
    expect(bad.json().detail).toMatch(/email address/);
    answer = "busy";
    const busy = await app.inject({ method: "POST", url: "/api/cloud/waitlist", payload: { email: "me@example.com" } });
    expect(busy.statusCode).toBe(429);
  });

  it("refuses a missing email without asking the waitlist", async () => {
    const res = await app.inject({ method: "POST", url: "/api/cloud/waitlist", payload: {} });
    expect(res.statusCode).toBe(422);
    expect(posted).toHaveLength(0);
  });

  it("hands the dialog the survey token when the waitlist sends one", async () => {
    answer = `joined&t=${TOKEN}`;
    const res = await app.inject({ method: "POST", url: "/api/cloud/waitlist", payload: { email: "me@example.com" } });
    expect(res.json()).toEqual({ status: "joined", survey_token: TOKEN });
  });

  it("sends the survey answers, and only those", async () => {
    answer = "thanks";
    const res = await app.inject({
      method: "POST",
      url: "/api/cloud/waitlist/survey",
      payload: { token: TOKEN, answers: { use: "music", made_for: "videos", gpu: "no", heard: "search" } },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: "thanks" });
    expect(posted).toHaveLength(1);
    expect(posted[0].path).toBe("/waitlist/survey");
    expect(posted[0].origin).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
    expect(Object.fromEntries(new URLSearchParams(posted[0].body))).toEqual({
      t: TOKEN,
      use: "music",
      made_for: "videos",
      gpu: "no",
      heard: "search",
      website: "",
    });
  });

  it("answers 410 when the token has expired", async () => {
    answer = "expired";
    const res = await app.inject({ method: "POST", url: "/api/cloud/waitlist/survey", payload: { token: TOKEN, answers: { gpu: "yes" } } });
    expect(res.statusCode).toBe(410);
    expect(res.json().detail).toMatch(/still on the list/);
  });

  it("refuses a bad token or an answer the survey doesn't have, without asking the waitlist", async () => {
    const payloads = [
      {},
      { token: "short", answers: {} },
      { token: `${TOKEN}?x=1`, answers: {} },
      { token: TOKEN },
      { token: TOKEN, answers: { use: "everything" } },
      { token: TOKEN, answers: { gpu: "yes", email: "me@example.com" } },
    ];
    for (const payload of payloads) {
      const res = await app.inject({ method: "POST", url: "/api/cloud/waitlist/survey", payload });
      expect(res.statusCode).toBe(422);
    }
    expect(posted).toHaveLength(0);
  });
});
