# Dubbing endpoints

These endpoints [dub a video](./DUBBING.md) into one or more languages. The server
never opens the video: the caller sends the picture file and its sound
separately, and puts the finished sound back.

Any endpoint can also return the
[common errors](./API-ERRORS.md#common-errors). An unknown dub or line,
or a language the dub isn't in, is a `404`.

| Endpoint | Does |
|---|---|
| `GET /api/dubs/setup` | The longest video accepted, each engine and model needed with `ready`, and the `inputs`, `outputs` and `text_languages` (for subtitle files) |
| `GET /api/dubs` | Every dub, newest first |
| `POST /api/dubs` | Creates a dub. Returns `201` with a [dub object](#dub-object) |
| `POST /api/dubs/from-subtitles` | Creates a dub with no video from a [subtitle file](#use-a-subtitle-file). Returns `201` |
| `PUT /api/dubs/<DUB_ID>/subtitles` | Makes the lines those of a [subtitle file](#use-a-subtitle-file). Replaces every line |
| `GET /api/dubs/<DUB_ID>` | One dub |
| `PATCH /api/dubs/<DUB_ID>` | Changes the [fields below](#change-a-dub) |
| `DELETE /api/dubs/<DUB_ID>` | Deletes the dub and its files for good. Returns `204` |
| `PUT /api/dubs/<DUB_ID>/video` | Stores the video, up to 2 GB. The `Content-Type` must be the dub's `mime` |
| `PUT /api/dubs/<DUB_ID>/audio` | Stores the video's sound as a WAV, starting when the picture does. A `409` once `prepare` has started: start a new dub for other sound |
| `GET /api/dubs/<DUB_ID>/video`, `/audio` | The files as they were sent |
| `POST /api/dubs/<DUB_ID>/prepare` | Separates, transcribes, times and translates, from where the last job stopped. With `{"restart": true}` it transcribes again and replaces every line |
| `POST /api/dubs/<DUB_ID>/translate` | Translates lines whose `source` changed, or those named |
| `POST /api/dubs/<DUB_ID>/speak` | Speaks lines with no up-to-date take, or those named |
| `PATCH /api/dubs/<DUB_ID>/lines/<LINE_ID>` | Changes `source` or `speaker` |
| `PATCH /api/dubs/<DUB_ID>/languages/<CODE>/lines/<LINE_ID>` | Changes the `text` of a line in one language |
| `GET /api/dubs/<DUB_ID>/languages/<CODE>/lines/<LINE_ID>/audio` | One line's take, as a WAV |
| `GET /api/dubs/<DUB_ID>/languages/<CODE>/mix` | The dubbed sound, as a WAV as long as the original |
| `GET /api/dubs/<DUB_ID>/languages/<CODE>/subtitles` | SRT, or VTT with `?format=vtt` |
| `GET /api/dubs/<DUB_ID>/languages/<CODE>/cues` | The same subtitles as `cues`, each with `start_s`, `end_s` and `text` |

`prepare`, `translate` and `speak` return `202` with a `job_id`; follow it with
the [job endpoints](./API-JOBS.md). Its `kind` is `dub`, and `eta_s` is the
seconds left, or null while that can't be told. They are refused when
the server can't run models itself.

`translate` and `speak` cover every language and line unless the body names
some: `{"languages": ["fr", "ja"], "line_ids": ["<LINE_ID>"]}`.

## Create a dub

| Name | Type | Required | Description |
|---|---|---|---|
| `name` | string | Yes | 1 to 200 characters |
| `file_name` | string | Yes | The video's own file name |
| `mime` | string | Yes | `video/mp4` or `video/quicktime` |
| `duration_s` | number | Yes | Up to 1800 |
| `languages` | array of strings | Yes | Codes from `outputs` in `GET /api/dubs/setup` |
| `source_language` | string or null | No | A code from `inputs`. Null, the default, detects it |

## Use a subtitle file

| Name | Type | Required | Description |
|---|---|---|---|
| `text` | string | Yes | The whole SRT or VTT file, up to 2 million characters and 3000 lines |
| `language` | string | Yes | What it is written in: a code from `text_languages` |
| `name`, `file_name`, `languages` | | For a new dub | As when you [create a dub](#create-a-dub) |

Call `prepare` next. A dub with no video needs a library voice for each speaker.

## Change a dub

| Name | Type | Description |
|---|---|---|
| `name` | string | 1 to 200 characters |
| `languages` | array of strings | All of them, in order. One left out is deleted with its takes |
| `source_language` | string or null | Used the next time the video is transcribed |
| `speakers` | array | All of them, 1 to 8, each with `name`, `voice_id` and, unless it is new, `id`. The lines of one left out go to the first |
| `consent` | boolean | Whether you may use the voices in the video |
| `subtitle_style` | object | `size` (`small`, `medium`, `large`), `position` (`bottom`, `top`), `color` (`#rrggbb`), `background` (`outline`, `box`, `none`) and `font` (`sans`, `serif`, `mono`), all required |

## Dub object

| Field | Type | Description |
|---|---|---|
| `video` | object or null | Null for a dub made from a subtitle file alone |
| `origin` | string | `speech` or `subtitles`: where the lines came from |
| `unfinished` | object or null | `done` and `total` steps of a transcription that stopped part way. `prepare` carries on |
| `source_choice` | string or null | The language you said is spoken. Null detects it |
| `source_language` | string or null | The language that was transcribed. Null until then |
| `speakers[].voice_id` | string or null | A cloned voice from the Voice Lab, or null for the speaker's own |
| `consent_at` | string or null | When `consent: true` was sent. `speak` in a speaker's own voice is a `400` without it |
| `job_id` | string or null | The job working on this dub now |
| `lines[].source` | string | What is said |
| `lines[].start_s`, `end_s` | number | Where it is said |
| `lines[].speaker` | string | The id of one of the `speakers` |
| `languages[].code` | string | The language |
| `languages[].mix_version` | string or null | Changes with the dubbed sound. Null until a line is spoken |
| `languages[].lines` | array | One for each of the dub's `lines`, in the same order |

Each line in a language has:

| Field | Type | Description |
|---|---|---|
| `line_id` | string | The line it belongs to |
| `text` | string | The translation |
| `translation_stale` | boolean | `source` changed after it was translated |
| `take` | object or null | `duration_s`, `seed`, `heard` and `problem`. `heard` is what the check heard, null when nothing here knows the language. `problem` is null when it passed or wasn't checked |
| `take_stale` | boolean | The words, the speaker or the voice changed after it was spoken. A speaker's own voice changes when other lines become the longest they speak without a break |
| `estimate_s` | number or null | Roughly how long it will take to say. Null when the take is up to date, and for languages without a measured speaking rate |
| `place` | object or null | `start_s`, `end_s`, `speed`, and `long` when the take doesn't fit |
