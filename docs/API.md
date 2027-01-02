# HTTP API

Not a developer? Start with the [guides to making sound](./GENERATING.md).

The app itself uses this API, so a script can do anything the app does. The
[API quickstart](./API-QUICKSTART.md) makes a first request.

## Base URL

The server listens on this address by default:

```text
http://127.0.0.1:17494
```

Routes are under `/api/`, audio under `/files/`, images under `/artwork/`,
OpenAI-compatible routes under `/v1/`, ElevenLabs-compatible routes under
`/elevenlabs/`, and MCP at `/mcp`. Bodies are JSON unless an endpoint says
otherwise: uploads take WAV, and some endpoints return audio or an event
stream.

## Request rules

Three checks run before any endpoint, so a web page in a browser cannot drive
the server.

| Check | Rule | Refused with |
|---|---|---|
| Host | The `Host` header must name `localhost`, `127.0.0.1` or `[::1]` (any port), the host passed to `soundbox --host`, or a name in `MIRLI_ALLOWED_HOSTS`. Binding a wildcard (`--host 0.0.0.0`) turns this off, except on `/mcp` | `403` |
| Mutating requests | `POST`, `PUT`, `PATCH` and `DELETE` under `/api/` need a non-simple `Content-Type` (`application/json`, or `audio/wav`, `application/octet-stream` or a `video/` type on uploads) or an `X-Soundbox` header with any value. The `/v1/` and `/elevenlabs/` routes have [their own rule](./API-OPENAI.md#requests-from-a-browser) | `403` |
| Access token | When the server runs with `MIRLI_API_TOKEN`, every `/api/`, `/v1/`, `/elevenlabs/`, `/mcp`, `/files/` and `/artwork/` request needs `Authorization: Bearer <TOKEN>` or the session cookie from [signing in](./API-SERVER.md). Health and the three sign-in endpoints stay open | `401` |

A request with no body therefore sends the header:

```bash
curl -X POST -H 'X-Soundbox: 1' http://127.0.0.1:17494/api/sessions
```

[Access token](./INSTALL-ACCESS.md#access-token) describes how to set a token.

## Conventions

- **Jobs.** Slow work runs as a job. An endpoint that starts one returns
  `202 Accepted` with `{ "job_id": "<JOB_ID>" }`, and the
  [jobs endpoints](./API-JOBS.md) report its progress and result.
- **Parameters.** In the parameter tables, `<SOUND_ID>` is a path parameter,
  `?limit` a query parameter, and a bare name such as `prompt` a body field.
- **Errors.** An error is a status and a `detail`. [Errors](./API-ERRORS.md)
  lists the status codes, the body shapes, and the errors any endpoint can
  return.

## Endpoint groups

The endpoints are grouped as `server/src/routes/` registers them:

| Group | Covers |
|---|---|
| [Generation](./API-GENERATE.md) | Render, generate, stems, repaint |
| [Jobs](./API-JOBS.md) | Job status, events and cancelling |
| [Speech](./API-SPEECH.md) | Speech, streaming, conversion, transcription |
| [Voices](./API-VOICES.md) | Saved voices, their clips, export and import |
| [Sounds](./API-SOUNDS.md) | The library, uploads, edits and audio files |
| [Sessions and projects](./API-SESSIONS.md) | Grouping sounds |
| [Trash](./API-TRASH.md) | Deleted sounds, sessions and audiobooks, restoring them, and emptying the trash |
| [Stories](./API-STORIES.md) | Scripts and studio timelines |
| [Story video](./API-STORY-VIDEO.md) | A story's video, its markers and the video export |
| [Story segments](./API-SEGMENTS.md) | Lines, pauses, clips, MIDI takes |
| [Story tracks](./API-TRACKS.md) | Lanes and device chains |
| [Audiobooks](./API-AUDIOBOOKS.md) | Books, chapters, paragraphs, import, cast, rendering, beds, export and listening |
| [Dubbing](./API-DUBBING.md) | Videos to dub, their lines, translating and speaking them |
| [Models](./API-MODELS.md) | Model status, downloads and loading |
| [audio.cpp runtime](./API-AUDIOCPP.md) | The model catalogue and the inference engine |
| [Artwork](./API-ARTWORK.md) | Cover art, voice avatars and image models |
| [Instruments](./API-INSTRUMENTS.md) | Sampled instruments for the studio |
| [Server](./API-SERVER.md) | Health, capabilities, sign-in, updates, logs |
| [Settings and profiles](./API-SETTINGS.md) | Settings, folders and separate libraries |
| [MCP activity](./API-AGENTS.md) | What agents have done over MCP |
| [Prompt assistant](./API-ASSISTANT.md) | Prompt rewriting, lyrics, chat, studio commands and the audiobook assistant |
| [Chat history](./API-CONVERSATIONS.md) | Saved assistant conversations |
| [OpenAI-compatible](./API-OPENAI.md) | Speech and transcription in OpenAI's request shapes |
| [ElevenLabs-compatible](./API-ELEVENLABS.md) | Speech, sound effects, transcription and voices in ElevenLabs' request shapes |

## Other routes

| Route | Where it is described |
|---|---|
| `/api/endpoints` | [Custom endpoints](./ENDPOINTS-REFERENCE.md#http-api) |
| `/mcp` | [MCP tools](./MCP.md) |
| `/api/calls`, `/api/characters` | [Live voice calls](https://github.com/mirli-ai/soundbox/blob/main/live/README.md). Not registered with `MIRLI_CALLS=0` |
| `/api/trainer`, `/api/voices/trained`, `/api/voices/<VOICE_ID>/train`, `/training-clips` | Registered only with `MIRLI_SING=1`; [trained singing voices](./API-VOICES.md#trained-singing-voices) |
| `GET /` | The built app when it is staged in `server/web`, otherwise a JSON stub |

The website's [API and MCP reference](https://mirli.app/docs/reference/) has a
copy-paste quickstart and the MCP tool list.
