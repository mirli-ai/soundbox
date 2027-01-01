# Dubbing endpoints

These endpoints [dub a video](./DUBBING.md) from English to Spanish. The server
never opens the video: the caller sends the picture file and its sound
separately, and puts the finished sound back.

Any endpoint can also return the
[common errors](./API-ERRORS.md#common-errors). An unknown dub or line is a
`404`.

| Endpoint | Does |
|---|---|
| `GET /api/dubs/setup` | The longest video accepted, and each engine and model needed with `ready` |
| `GET /api/dubs` | Every dub, newest first |
| `POST /api/dubs` | Creates a dub. Returns `201` with a [dub object](#dub-object) |
| `GET /api/dubs/<DUB_ID>` | One dub |
| `PATCH /api/dubs/<DUB_ID>` | Changes `name`, `voice_id` or `consent` |
| `DELETE /api/dubs/<DUB_ID>` | Deletes the dub and its files for good. Returns `204` |
| `PUT /api/dubs/<DUB_ID>/video` | Stores the video, up to 2 GB. The `Content-Type` must be the dub's `mime` |
| `PUT /api/dubs/<DUB_ID>/audio` | Stores the video's sound as a WAV, starting when the picture does. A `409` once `prepare` has started: start a new dub for other sound |
| `POST /api/dubs/<DUB_ID>/prepare` | Separates, transcribes, times and translates. Replaces every line |
| `POST /api/dubs/<DUB_ID>/translate` | Translates lines whose `source` changed, or those in `line_ids` |
| `POST /api/dubs/<DUB_ID>/speak` | Speaks lines with no up-to-date take, or those in `line_ids` |
| `PATCH /api/dubs/<DUB_ID>/lines/<LINE_ID>` | Changes `source` or `target` |
| `GET /api/dubs/<DUB_ID>/lines/<LINE_ID>/audio` | One line's take, as a WAV |
| `GET /api/dubs/<DUB_ID>/mix` | The dubbed sound, as a WAV as long as the original |
| `GET /api/dubs/<DUB_ID>/subtitles` | The Spanish as SRT, or VTT with `?format=vtt` |
| `GET /api/dubs/<DUB_ID>/video`, `/audio` | The files as they were sent |

`prepare`, `translate` and `speak` return `202` with a `job_id`; follow it with
the [job endpoints](./API-JOBS.md). Its `kind` is `dub`. They are refused when
the server can't run models itself.

## Create a dub

| Name | Type | Required | Description |
|---|---|---|---|
| `name` | string | Yes | 1 to 200 characters |
| `file_name` | string | Yes | The video's own file name |
| `mime` | string | Yes | `video/mp4` or `video/quicktime` |
| `duration_s` | number | Yes | Up to 120 |

## Dub object

| Field | Type | Description |
|---|---|---|
| `voice_id` | string or null | A cloned voice from the Voice Lab, or null for the speaker's own |
| `consent_at` | string or null | When `consent: true` was sent. `speak` in the speaker's own voice is a `400` without it |
| `job_id` | string or null | The job working on this dub now |
| `mix_version` | string or null | Changes with the dubbed sound. Null until a line is spoken |
| `lines[].source`, `target` | string | The English and the Spanish |
| `lines[].start_s`, `end_s` | number | Where the English is spoken |
| `lines[].translation_stale` | boolean | `source` changed after it was translated |
| `lines[].take` | object or null | `duration_s`, `seed`, `heard` (what the check heard) and `problem`, null when it passed |
| `lines[].take_stale` | boolean | The words or the voice changed after it was spoken |
| `lines[].place` | object or null | `start_s`, `end_s`, `speed`, and `long` when the take doesn't fit |
