/**
 * Join the Mirli Cloud waitlist from inside the app.
 *
 * The waitlist lives at cloud.mirli.app: a plain HTML form that posts an email
 * and answers with a redirect to `/?s=joined`, `/?s=invalid` or `/?s=busy`. The
 * app's sign-up dialog posts the email here, and this server posts that same
 * form on its behalf and reads the redirect. Done server-side because the form
 * only accepts posts from its own origin, which a page in the app is not.
 *
 * Nothing is sent until the person types an address and presses Join. Only the
 * email goes, nothing about the install.
 *
 * A waitlist that has questions to ask answers a new address with
 * `/?s=joined&t=TOKEN`. The dialog then shows four optional one-tap questions,
 * and {@link answerCloudSurvey} posts the picked answers with that token to
 * `<waitlist url>/survey`. Skipping sends nothing. A waitlist that sends no
 * token gets no questions asked.
 */

import { envVar } from "./env.js";
import { getLogger } from "./logging.js";

const _logger = getLogger("mirli.cloud");

/** The waitlist form's action. `MIRLI_CLOUD_WAITLIST_URL` points a fork or a
 *  test at another one. */
export const DEFAULT_WAITLIST_URL = "https://cloud.mirli.app/waitlist";
const TIMEOUT_MS = 10_000;

export type WaitlistState = "joined" | "invalid" | "busy";

export interface WaitlistResult {
  state: WaitlistState;
  /** Set when the waitlist wants the survey answered: what to send the answers with. */
  surveyToken: string | null;
}

/** The survey's questions and the answers each one takes. The waitlist stores
 *  only these values; anything else is dropped here and never sent. */
export const SURVEY_CHOICES = {
  use: ["music", "voice", "sfx", "mix"],
  made_for: ["videos", "games", "podcasts", "music", "other"],
  gpu: ["yes", "no", "unsure"],
  heard: ["search", "social", "github", "friend", "other"],
} as const;

export type SurveyQuestion = keyof typeof SURVEY_CHOICES;
export type SurveyAnswers = { [Q in SurveyQuestion]?: (typeof SURVEY_CHOICES)[Q][number] };
export type SurveyResult = "thanks" | "expired" | "busy";

const SURVEY_TOKEN = /^[A-Za-z0-9_-]{16,128}$/;

export function isSurveyToken(v: unknown): v is string {
  return typeof v === "string" && SURVEY_TOKEN.test(v);
}

/** Only the questions and values the survey has. */
export function cleanSurveyAnswers(answers: unknown): SurveyAnswers {
  const out: Record<string, string> = {};
  if (!answers || typeof answers !== "object") return out;
  for (const q of Object.keys(SURVEY_CHOICES) as SurveyQuestion[]) {
    const v = (answers as Record<string, unknown>)[q];
    if (typeof v === "string" && (SURVEY_CHOICES[q] as readonly string[]).includes(v)) out[q] = v;
  }
  return out as SurveyAnswers;
}

export class WaitlistUnreachable extends Error {
  constructor() {
    super("Could not reach Mirli Cloud. Check your connection and try again.");
    this.name = "WaitlistUnreachable";
  }
}

export function waitlistUrl(): string {
  return envVar("MIRLI_CLOUD_WAITLIST_URL") || DEFAULT_WAITLIST_URL;
}

/**
 * Post `email` to the waitlist form and say how it went. Throws
 * {@link WaitlistUnreachable} when there is no answer, or one this does not
 * understand.
 */
export async function joinCloudWaitlist(
  email: string,
  opts: { url?: string; fetch?: typeof fetch } = {},
): Promise<WaitlistResult> {
  const url = opts.url ?? waitlistUrl();
  // `website` is the form's honeypot; a person leaves it empty.
  const { status, params } = await postForm(url, new URLSearchParams({ email, website: "" }), opts.fetch);
  const state = params?.get("s");
  if (state === "joined" || state === "invalid" || state === "busy") {
    const t = state === "joined" ? params?.get("t") : null;
    return { state, surveyToken: isSurveyToken(t) ? t : null };
  }
  _logger.warning(`waitlist: unexpected answer ${status}${state ? ` s=${state.slice(0, 20)}` : ""}`);
  throw new WaitlistUnreachable();
}

/**
 * Post the picked survey answers with the token the join came back with.
 * "expired" when the token is used up or older than the waitlist allows.
 * Throws {@link WaitlistUnreachable} like the join does.
 */
export async function answerCloudSurvey(
  token: string,
  answers: SurveyAnswers,
  opts: { url?: string; fetch?: typeof fetch } = {},
): Promise<SurveyResult> {
  if (!isSurveyToken(token)) return "expired";
  const url = `${(opts.url ?? waitlistUrl()).replace(/\/+$/, "")}/survey`;
  const body = new URLSearchParams({ t: token, ...cleanSurveyAnswers(answers), website: "" });
  const { status, params } = await postForm(url, body, opts.fetch);
  const state = params?.get("s");
  if (state === "thanks" || state === "expired" || state === "busy") return state;
  _logger.warning(`waitlist survey: unexpected answer ${status}${state ? ` s=${state.slice(0, 20)}` : ""}`);
  throw new WaitlistUnreachable();
}

/** Post a form as the waitlist's own page would, and read the redirect's query. */
async function postForm(
  url: string,
  body: URLSearchParams,
  fetchFn: typeof fetch = fetch,
): Promise<{ status: number; params: URLSearchParams | null }> {
  let res: Response;
  try {
    res = await fetchFn(url, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", origin: new URL(url).origin },
      body,
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (e) {
    _logger.warning(`waitlist: ${e instanceof Error ? e.message : String(e)}`);
    throw new WaitlistUnreachable();
  }
  const location = res.headers.get("location");
  return { status: res.status, params: location ? new URL(location, url).searchParams : null };
}
