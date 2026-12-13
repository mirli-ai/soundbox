/**
 * The Mirli Cloud waitlist, joined from the app's sign-up dialog. See
 * cloudWaitlist.ts for where the address goes.
 */

import type { FastifyInstance } from "fastify";
import { z } from "zod";

import { answerCloudSurvey, joinCloudWaitlist, WaitlistUnreachable } from "../cloudWaitlist.js";
import { HttpError } from "./helpers.js";

const bodySchema = z.object({ email: z.string().trim().min(3).max(254) });

// The survey's own values, as in cloudWaitlist.ts SURVEY_CHOICES. All optional.
const surveySchema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{16,128}$/),
  answers: z
    .object({
      use: z.enum(["music", "voice", "sfx", "mix"]).optional(),
      made_for: z.enum(["videos", "games", "podcasts", "music", "other"]).optional(),
      gpu: z.enum(["yes", "no", "unsure"]).optional(),
      heard: z.enum(["search", "social", "github", "friend", "other"]).optional(),
    })
    .strict(),
});

export function registerCloud(
  app: FastifyInstance,
  join: typeof joinCloudWaitlist = joinCloudWaitlist,
  answer: typeof answerCloudSurvey = answerCloudSurvey,
): void {
  app.post("/api/cloud/waitlist", async (request) => {
    const { email } = bodySchema.parse(request.body ?? {});
    let result;
    try {
      result = await join(email);
    } catch (e) {
      if (e instanceof WaitlistUnreachable) throw new HttpError(502, e.message);
      throw e;
    }
    if (result.state === "invalid") throw new HttpError(400, "That doesn't look like an email address.");
    if (result.state === "busy") throw new HttpError(429, "Too many sign-ups from here just now. Try again in an hour.");
    return { status: "joined" as const, survey_token: result.surveyToken };
  });

  // The four optional questions the dialog asks after a join. Sent only when
  // the person presses Send; Skip never reaches here.
  app.post("/api/cloud/waitlist/survey", async (request) => {
    const { token, answers } = surveySchema.parse(request.body ?? {});
    let result;
    try {
      result = await answer(token, answers);
    } catch (e) {
      if (e instanceof WaitlistUnreachable) throw new HttpError(502, e.message);
      throw e;
    }
    if (result === "expired") throw new HttpError(410, "Those questions have expired. You're still on the list.");
    if (result === "busy") throw new HttpError(429, "Too many answers from here just now. You're still on the list.");
    return { status: "thanks" as const };
  });
}
