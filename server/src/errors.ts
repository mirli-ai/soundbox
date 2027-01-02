/**
 * Shared error types.
 *
 * `ModelError` lives in its own module
 * so the DSP layer can throw it without
 * importing the model registry (which would be a cycle).
 */

/**
 * Raised for anything the user could plausibly fix (missing deps, gated repo,
 * OOM, a missing edit parameter). The message is shown verbatim in the UI, so
 * write it for a human.
 */
export class ModelError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ModelError";
  }
}

/** The engine failed at a request that was fine. A server error, so a client may try again. */
export class EngineFault extends ModelError {}

/** A render that used up its time limit. Trying it again would take as long. */
export class RenderTimeout extends EngineFault {}

/** The engine stopped, or stopped answering, in the middle of a request. */
export class LostConnection extends EngineFault {}

/** The text was only tags the model cannot perform, so there is nothing to read. */
export class NothingToRead extends ModelError {}

/**
 * Thrown by `JobHandle.checkCancelled()` to unwind a runner the user cancelled;
 * the job worker treats it as a clean stop rather than a failure.
 * Kept here so a model can
 * raise it mid-generation without importing the job queue.
 */
export class CancelledJob extends Error {
  constructor(message = "Cancelled") {
    super(message);
    this.name = "CancelledJob";
  }
}

/**
 * Raised when the generation queue is already at its depth limit.
 *
 * Its own type rather than a `ModelError` because it is not about a model and
 * the caller can act on it specifically — the UI says how many are waiting and
 * offers the queue rather than showing a generation failure. Answered with 429
 * at the boundary: the request was fine, there is just no room right now.
 */
export class QueueFull extends Error {
  constructor(message: string) {
    super(message);
    this.name = "QueueFull";
  }
}

/**
 * Raised when a streamed read is asked of a model, build or option that can't
 * stream. Answered with 409: the request is well-formed, but this model can't
 * do it here — the caller should use `/api/speak` (or another model) instead.
 */
export class StreamUnsupported extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StreamUnsupported";
  }
}

/**
 * Raised when a stream would have to wait for the GPU. Answered with 409 and
 * `retry_after_s`: a game or agent would rather know now than queue behind a
 * long render.
 */
export class GpuBusy extends Error {
  readonly retryAfterS: number | null;
  constructor(message: string, retryAfterS: number | null = null) {
    super(message);
    this.name = "GpuBusy";
    this.retryAfterS = retryAfterS;
  }
}

/** A story whose timeline plays a sound: enough to name it to the user. */
export interface StoryRef {
  id: string;
  title: string;
}

/**
 * Raised when a sound cannot be deleted because a story timeline still plays
 * it. Answered with 409: deleting it would leave a hole in someone's
 * arrangement, so the caller is told which stories to take it off first
 * rather than having the clips removed behind their back.
 */
export class SoundInUse extends Error {
  readonly stories: StoryRef[];
  /** `session`: the delete was of a whole session, one of whose sounds is on
   *  a timeline. */
  constructor(stories: StoryRef[], target: "sound" | "session" = "sound") {
    const titles = stories.map((s) => `"${s.title}"`);
    const shown = titles.slice(0, 3);
    const more = titles.length - shown.length;
    const list =
      more > 0
        ? `${shown.join(", ")} and ${more} more`
        : shown.length > 1
          ? `${shown.slice(0, -1).join(", ")} and ${shown[shown.length - 1]}`
          : shown[0];
    const subject = target === "session" ? "A sound in this session" : "This sound";
    const then = target === "session" ? "delete the session" : "delete it";
    super(
      stories.length === 1
        ? `${subject} is on the timeline of the story ${list}. Remove it from that timeline first, then ${then}.`
        : `${subject} is on the timelines of ${stories.length} stories: ${list}. Remove it from those timelines first, then ${then}.`,
    );
    this.name = "SoundInUse";
    this.stories = stories;
  }
}
