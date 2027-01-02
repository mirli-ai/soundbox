# ElevenLabs-compatible endpoints

Nine endpoints under `/elevenlabs/` take the same requests as ElevenLabs' API,
so an app or SDK written for ElevenLabs can use Mirli by changing its base URL.
They cover speech, sound effects, transcription, voices and models, and run the
same models through the same queue as the
[speech endpoints](./API-SPEECH.md).

The base URL is `http://127.0.0.1:17494/elevenlabs`. The API key can be any
string, unless the server has an
[access token](./INSTALL-ACCESS.md#access-token); then the token is the key,
sent as `xi-api-key: <TOKEN>`. `Authorization: Bearer <TOKEN>` works too.

Voice ids are Mirli's own. An ElevenLabs voice id is unknown here and returns
`404`, so an app with one written into it needs a new id from
[List voices](#list-voices).

## Use an ElevenLabs SDK

This example points ElevenLabs' JavaScript SDK at Mirli:

```js title="JavaScript"
import { createWriteStream } from "node:fs";
import { Readable } from "node:stream";
import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";

const client = new ElevenLabsClient({
  baseUrl: "http://127.0.0.1:17494/elevenlabs",
  apiKey: "mirli",
});

const audio = await client.textToSpeech.convert("default", {
  text: "Hello from Mirli.",
  modelId: "eleven_multilingual_v2",
  outputFormat: "wav_44100",
});
Readable.fromWeb(audio).pipe(createWriteStream("hello.wav"));
```

The Python SDK works the same way, with `base_url`:

```python title="Python"
from elevenlabs.client import ElevenLabs

client = ElevenLabs(base_url="http://127.0.0.1:17494/elevenlabs", api_key="mirli")

audio = client.text_to_speech.convert(
    "default",
    text="Hello from Mirli.",
    model_id="eleven_multilingual_v2",
    output_format="wav_44100",
)
with open("hello.wav", "wb") as file:
    for chunk in audio:
        file.write(chunk)
```

`convert_realtime` needs one more line, shown under
[Stream text into speech](#stream-text-into-speech).

## Errors

Every endpoint here uses ElevenLabs'
[error shape](./API-ERRORS.md#elevenlabs-error-shape), an object under
`detail`. Each endpoint lists the errors it returns itself. Any endpoint can
also return these:

| Status | `code` | Cause |
|---|---|---|
| `400` | `invalid_parameters`, `missing_required_field` | The request failed validation. `param` names the field |
| `401` | `missing_api_key`, `invalid_api_key` | The access token is missing or wrong |
| `403` | `forbidden` | The host is not served, or a web page on another site sent the request. The rule is [the same as under `/v1/`](./API-OPENAI.md#requests-from-a-browser) |
| `404` | `not_found` | Mirli does not provide this endpoint |
| `429` | `system_busy` | The job queue is full |
| `429` | `rate_limit_exceeded` | The address sent 30 wrong access tokens in ten minutes |
| `500` | `internal_error` | The job failed. `message` says why |

Responses carry the request's id in `request-id` and `x-request-id`.

## Output formats

`output_format` is a query parameter on the endpoints that return audio.

| Format | Available | Response type |
|---|---|---|
| `mp3_22050_32`, `mp3_24000_48`, `mp3_44100_32`, `_64`, `_96`, `_128`, `_192` | With `ffmpeg` on the server. `mp3_44100_128` is the default | `audio/mpeg` |
| `pcm_8000`, `_16000`, `_22050`, `_24000`, `_32000`, `_44100`, `_48000` | Always. Headerless 16-bit little-endian mono | `audio/pcm` |
| `wav_8000` to `wav_48000`, the same rates | Always, except on the two stream endpoints | `audio/wav` |
| `ulaw_8000`, `alaw_8000` | Always. Headerless mono | `audio/basic`, `audio/x-alaw-basic` |
| `opus_48000_*` | No | |

A format that is not available is `400` `invalid_output_format`, and `message`
lists the ones that are. Without `ffmpeg` that includes a request that names no
format, because the default is MP3.

## Create speech

`POST /elevenlabs/v1/text-to-speech/<VOICE_ID>`

Reads text aloud and returns the whole file. `<VOICE_ID>` is an id or name from
[List voices](#list-voices), or `default` for the model's default voice.

The model is the one `model_id` names when it is a speech model here; otherwise
the model the voice was made on, when it is ready; otherwise a ready speech
model, never one that may charge per read. A name the server does not know,
such as `eleven_multilingual_v2`, falls through to the next choice.

| Name | Type | Required | Description |
|---|---|---|---|
| `text` | string | Yes | 1 to 20,000 characters |
| `model_id` | string | No | A Mirli speech model, by id or name |
| `language_code` | string | No | Used when the model has a setting for that language, ignored otherwise |
| `voice_settings` | object | No | `speed`, 0.25 to 4, is used. See [Supported fields](#speech) |
| `seed` | integer | No | 0 to 4294967295 |
| `apply_text_normalization` | string | No | `auto`, `on` or `off`. See [Supported fields](#speech) |

This request reads one line as WAV:

```bash
curl "http://127.0.0.1:17494/elevenlabs/v1/text-to-speech/default?output_format=wav_44100" \
  -H 'xi-api-key: mirli' \
  -H 'Content-Type: application/json' \
  -d '{"text": "Hello from Mirli.", "model_id": "eleven_multilingual_v2"}' \
  -o hello.wav
```

A successful response is `200 OK` with the audio. `X-Soundbox-Model` and
`X-Soundbox-Voice` name what read it. The read is not kept in the library.

| Status | Cause |
|---|---|
| `400` | `empty_text` or `text_too_long` |
| `400` | `invalid_voice_settings`: a setting has the wrong type or `speed` is out of range |
| `400` | `invalid_voice_id`: the voice cannot be read on this model, for example because the model it was made on is not installed |
| `400` | `unsupported_model`: `model_id` names a Mirli model that cannot speak |
| `400` | `invalid_output_format` |
| `404` | `voice_not_found`: no voice has this id. Mirli never reads in another voice instead |
| `404` | `model_not_found`: the named model is not downloaded, or no speech model is ready |
| `409` | `conflict`: cancelled from the app |

## Create speech with timestamps

`POST /elevenlabs/v1/text-to-speech/<VOICE_ID>/with-timestamps`

Takes the same request as [Create speech](#create-speech) and returns JSON. It
needs the Qwen3 Forced Aligner model; see
[Word timings](./API-SPEECH.md#word-timings). `language_code` also says which
language to time.

| Field | Type | Description |
|---|---|---|
| `audio_base64` | string | The audio, in `output_format` |
| `alignment` | object or null | `characters`, `character_start_times_seconds` and `character_end_times_seconds`, one entry for each character of `text`. Mirli times words, and spreads a word's time over its characters. Null when the read can't be timed |
| `normalized_alignment` | null | Always null |

## Stream speech

`POST /elevenlabs/v1/text-to-speech/<VOICE_ID>/stream`

Takes the same request as [Create speech](#create-speech) and returns the same
errors. The audio is sent while it is being made when all of these hold:

- the model can stream (`supports.streaming` on the
  [model object](./API-MODELS.md#model-object))
- the text is at most 5,000 characters
- the format is `pcm_*`, `ulaw_8000` or `alaw_8000`

Otherwise, or when the GPU is busy, it arrives whole. MP3 is the default format
and always arrives whole, so ask for PCM when the delay matters. If a read fails
after the audio has started, the audio stops.

This request streams raw PCM:

```bash
curl -N "http://127.0.0.1:17494/elevenlabs/v1/text-to-speech/default/stream?output_format=pcm_24000" \
  -H 'Content-Type: application/json' \
  -d '{"text": "Hello from Mirli."}' \
  -o hello.pcm
```

## Stream text into speech

`GET /elevenlabs/v1/text-to-speech/<VOICE_ID>/stream-input` (WebSocket)

Takes text in pieces over a WebSocket and sends audio back while more text
arrives. It is what the Python SDK's `convert_realtime` uses.

The access token is read from the handshake, as `xi-api-key` or
`Authorization`. A token in the URL or in the first message is ignored, because
the connection is refused before either is read.

These are query parameters:

| Name | Type | Required | Description |
|---|---|---|---|
| `model_id`, `language_code`, `seed`, `apply_text_normalization` | | No | As on [Create speech](#create-speech) |
| `output_format` | string | No | As on [Stream speech](#stream-speech). MP3 is sent as it is made here |
| `auto_mode` | boolean | No | Read each sentence as soon as it is complete. Default `false` |
| `inactivity_timeout` | integer | No | Seconds without a message before the connection closes, held to 1 to 180. Default 20. Time spent making or sending audio does not count |

Each message you send is a JSON object:

| Name | Type | Required | Description |
|---|---|---|---|
| `text` | string | Yes | More text. `""` reads what is left and ends the stream. `" "` keeps the connection open |
| `try_trigger_generation` | boolean | No | Read the complete sentences received so far |
| `flush` | boolean | No | Read everything received so far |
| `voice_settings` | object | No | `speed` is used |
| `generation_config` | object | No | `chunk_length_schedule`: how many characters to collect before each read, 50 to 500 each. Default `[120, 160, 250, 290]` |

Mirli reads whole sentences, so a read starts at the end of the sentence that
reaches the schedule, not in the middle of it.

Each message you receive is a JSON object. `audio` holds base64 audio in the
output format, and the pieces join into one stream. `alignment` and
`normalizedAlignment` are always `null`. The last message is
`{"audio": null, "isFinal": true}`, and then the server closes the connection
with code `1000`.

This example streams with the Python SDK. The SDK replaces `http://` with
`wss://` for this call only, so a server without HTTPS needs the third
statement:

```python title="Python"
from elevenlabs.client import ElevenLabs

client = ElevenLabs(base_url="http://127.0.0.1:17494/elevenlabs", api_key="mirli")
client.text_to_speech._ws_base_url = "ws://127.0.0.1:17494/elevenlabs"


def words():
    yield "Hello from Mirli. "
    yield "This is read while it is written. "


with open("hello.mp3", "wb") as file:
    for chunk in client.text_to_speech.convert_realtime(
        "default", text=words(), model_id="eleven_multilingual_v2"
    ):
        file.write(chunk)
```

`_ws_base_url` is private to the SDK and can change in a later version. This
was tested with version 2.86.0.

An error before the connection opens is an ordinary response: `400`
`invalid_output_format` or `invalid_parameters`, `401`, `403`, or `426` for a
request that is not a WebSocket handshake. After that, an error is a message,
followed by a close with the same code:

```json
{
  "message": "No voice has the id 'shimmer'. GET /elevenlabs/v1/voices lists the voices on this server.",
  "error": "voice_not_found",
  "code": 1008
}
```

| Close code | `error` |
|---|---|
| `1008` | `input_message_json_decode_fail`: the message is not JSON |
| `1008` | `input_timeout_exceeded`: nothing was sent for `inactivity_timeout` |
| `1008` | `text_too_long`: over 20,000 characters are waiting to be read |
| `1008` | Any code of [Create speech](#create-speech) |
| `1009` | No message: a message you sent is over 64 KB |
| `1011` | `internal_error` |
| `1013` | No message: 16 connections are open |

Four reads from all connections together are worked on at once. The rest wait
their turn, and the connection stays open.

## Create a sound effect

`POST /elevenlabs/v1/sound-generation`

Makes a sound from a description. The model is the one `model_id` names when it
is a sound or music model here, otherwise a ready sound effect model, never one
that may charge per render.

| Name | Type | Required | Description |
|---|---|---|---|
| `text` | string | Yes | 1 to 2,000 characters |
| `duration_seconds` | number | No | 0.5 to 30, and no more than the model's own limit. Default 5 |
| `loop` | boolean | No | Make a sound that repeats without a seam. Needs at least 2 seconds |
| `model_id` | string | No | A Mirli model, by id or name |

This request makes a two-second sound:

```bash
curl "http://127.0.0.1:17494/elevenlabs/v1/sound-generation?output_format=wav_44100" \
  -H 'Content-Type: application/json' \
  -d '{"text": "Heavy wooden door slamming in a stone corridor", "duration_seconds": 2}' \
  -o door.wav
```

A successful response is `200 OK` with the audio. The sound is not kept in the
library.

| Status | Cause |
|---|---|
| `400` | `empty_text`, `text_too_long` or `invalid_output_format` |
| `400` | `unsupported_model`: `model_id` names a Mirli model that does not make sounds |
| `400` | `bad_request`: the model cannot run the request, such as a length past its limit |
| `404` | `model_not_found`: the named model is not downloaded, or no sound effect model is ready |
| `409` | `conflict`: cancelled from the app |

## Create a transcription

`POST /elevenlabs/v1/speech-to-text`

Turns speech into text. The body is `multipart/form-data`, up to 64 MB. The
model is the one `model_id` names when it is a ready transcription model,
otherwise a ready one.

| Name | Type | Required | Description |
|---|---|---|---|
| `file` | file | Yes | The audio. WAV is read directly; other formats need `ffmpeg` |
| `model_id` | string | No | A transcription model, by id or name |
| `language_code` | string | No | ISO 639-1 or 639-3, as a hint |
| `file_format` | string | No | `pcm_s16le_16` for headerless 16-bit mono PCM at 16 kHz |

This request transcribes `hello.wav`:

```bash
curl "http://127.0.0.1:17494/elevenlabs/v1/speech-to-text" \
  -F file=@hello.wav \
  -F model_id=scribe_v1
```

A successful response is `200 OK`:

```json
{
  "language_code": "eng",
  "language_probability": 0,
  "words": [],
  "text": "Hello from Mirli.",
  "audio_duration_secs": 1.62
}
```

`words` is always empty and `language_probability` is always 0, because Mirli's
transcription has neither. `language_code` is `und` when the language is not
known.

| Status | Cause |
|---|---|
| `400` | `invalid_parameters`: an option Mirli does not have, or an unsupported language. `param` names it |
| `400` | `missing_required_field`: there is no `file` with audio |
| `400` | `invalid_audio`: the file cannot be read as audio |
| `400` | `unsupported_model`: `model_id` names a Mirli model that does not transcribe |
| `404` | `model_not_found`: no transcription model is ready |
| `409` | `conflict`: cancelled from the app |

## List voices

`GET /elevenlabs/v1/voices`

Returns the saved voices, the ready models' own voices and `default`, all under
`voices`. The voices of a model that may charge per read are left out.

```bash
curl "http://127.0.0.1:17494/elevenlabs/v1/voices"
```

This is one entry, without the fields that are always `null`:

```json
{
  "voice_id": "7b3e2a1c-4d5f-4e6a-9b8c-0d1e2f3a4b5c",
  "name": "Ada",
  "category": "cloned",
  "labels": { "gender": "female", "language": "en" },
  "description": "Calm, for narration.",
  "available_for_tiers": [],
  "high_quality_base_model_ids": ["audiocpp-chatterbox"],
  "is_owner": true,
  "is_legacy": false,
  "is_mixed": false,
  "created_at_unix": 1767139200
}
```

`category` is `cloned` for a cloned voice and `premade` for the rest. `labels`
holds the voice's attributes, with Mirli's own values.
`high_quality_base_model_ids` names the models the voice belongs to.

This endpoint returns only the errors any endpoint can return.

## Search voices

`GET /elevenlabs/v2/voices`

Returns the same voices in pages. This is what the SDK's `voices.search` calls.

| Name | Type | Required | Description |
|---|---|---|---|
| `page_size` | integer | No | 1 to 100. Default 10 |
| `next_page_token` | string | No | From the previous page |
| `search` | string | No | Text in the name, description, category or labels |
| `sort` | string | No | `name` or `created_at_unix` |
| `sort_direction` | string | No | `asc` (the default) or `desc` |
| `voice_type` | string | No | `default` for the models' own voices. `personal`, `saved`, `non-default` and `non-community` for saved ones. `community` and `workspace` match nothing |
| `category` | string | No | `cloned` or `premade` |
| `gender`, `age`, `accent` | string | No | A label's value |
| `language`, `use_cases` | string | No | A label's value. Repeat the parameter for several |
| `voice_ids` | string | No | Repeat the parameter for several |

```bash
curl "http://127.0.0.1:17494/elevenlabs/v2/voices?page_size=20&search=ada"
```

A successful response is `200 OK` with `voices`, `has_more`, `total_count` and
`next_page_token`.

| Status | Cause |
|---|---|
| `400` | `invalid_page_size` or `invalid_cursor` |

## Get a voice

`GET /elevenlabs/v1/voices/<VOICE_ID>`

Returns one entry of [List voices](#list-voices), by its id.

```bash
curl "http://127.0.0.1:17494/elevenlabs/v1/voices/default"
```

| Status | Cause |
|---|---|
| `404` | `voice_not_found` |

## List models

`GET /elevenlabs/v1/models`

Returns the ready speech models as an array in ElevenLabs' model shape. This
endpoint takes no parameters.

```bash
curl "http://127.0.0.1:17494/elevenlabs/v1/models"
```

`languages` lists the languages a model has a setting for, and is empty for a
model without one. The cost fields are 0, because Mirli has no credits.

This endpoint returns only the errors any endpoint can return.

## Supported fields

Anything not listed on this page, such as dubbing, voice design, adding or
deleting voices, history, streaming with timestamps and the other WebSocket endpoints, returns
`404`.

### Speech

| ElevenLabs field | Mirli |
|---|---|
| `text` | **Supported**, up to 20,000 characters |
| `model_id` | **Partly**: a Mirli speech model id or name. Any other name falls back to the voice's model, then a ready one |
| `language_code` | **Partly**: for models with a language setting |
| `voice_settings.speed` | **Partly**: for models with a speed setting, held to the model's range |
| `voice_settings.stability`, `similarity_boost`, `style`, `use_speaker_boost`, `clone_strength` | **Ignored**: no Mirli model has the same control |
| `seed` | **Partly**: for models that take a seed. Seeds from 2147483648 up repeat the lower ones |
| `output_format` | **Partly**: see [Output formats](#output-formats) |
| `previous_text`, `next_text`, `previous_request_ids`, `next_request_ids` | **Ignored** |
| `apply_text_normalization` | **Supported**: `on` or `off`. English only. With `auto`, or without it, the `read_numbers` setting applies |
| `pronunciation_dictionary_locators`, `audio_effects`, `apply_language_text_normalization`, `use_pvc_as_ivc` | **Ignored** |
| `optimize_streaming_latency`, `enable_logging` | **Ignored** |

On [Stream text into speech](#stream-text-into-speech), `sync_alignment`,
`enable_ssml_parsing`, `single_use_token`, `authorization`, `xi_api_key` and
`pronunciation_dictionary_locators` are **Ignored**.

### Sound effects

| ElevenLabs field | Mirli |
|---|---|
| `text`, `loop`, `model_id`, `output_format` | **Supported**, within the limits above |
| `duration_seconds` | **Partly**: with none given the sound is 5 seconds, not a length guessed from the text |
| `prompt_influence` | **Ignored** |

### Transcriptions

| ElevenLabs field | Mirli |
|---|---|
| `file`, `file_format`, `language_code` | **Supported** |
| `model_id` | **Partly**: a transcription model id or name; other values pick a ready one |
| `timestamps_granularity` | **Refused** unless it is `none` or left out |
| `diarize`, `use_multi_channel`, `webhook` | **Refused** when true |
| `source_url`, `cloud_storage_url`, `additional_formats`, `entity_detection`, `entity_redaction`, `transcript_edit` | **Refused** unless `null` |
| Every other field | **Ignored** |

A refused field is `400` `invalid_parameters`.
