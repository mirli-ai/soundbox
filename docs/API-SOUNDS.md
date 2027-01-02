# Sounds endpoints

A sound is one audio file in the library and the row that describes it. These
endpoints read and change sounds, add audio from disk, make edited copies, and
serve the files. Cover art is on [Artwork endpoints](./API-ARTWORK.md).

Each endpoint lists the errors it returns itself. Any endpoint can also return
the [common errors](./API-ERRORS.md#common-errors).

## Sound object

The sound endpoints return this object:

| Field | Type | Description |
|---|---|---|
| `id` | string | The sound's id |
| `created_at` | string | ISO 8601 time it was made |
| `model` | string | The model id that made it. For an upload, the upload's `source` |
| `prompt`, `negative_prompt`, `lyrics`, `track_name` | string or null | What it was made from |
| `edit`, `edit_options` | string or null, object or null | The edit that made it from `parent_id`: `extend`, `cover` or `repaint` |
| `duration_s` | number | Length in seconds |
| `seed`, `steps`, `cfg` | number or null | Settings it was made with |
| `sample_rate`, `channels` | integer | Audio format |
| `file` | string | URL of the WAV, `/files/<ID>.wav` |
| `peaks` | number[] | 256 normalised peaks for drawing the waveform |
| `favorite` | boolean | Marked as a favourite |
| `tags` | string[] | Lower-case tags |
| `name` | string | Display name |
| `size_bytes` | integer | File size |
| `session_id`, `project_id` | string or null | Where it is filed |
| `effective_project_id` | string or null | `project_id`, or the session's project when the sound has none |
| `source` | string | Where the request came from: `app`, `api` or `mcp` |
| `client` | string or null | The MCP client name and version, when an agent made it |
| `parent_id` | string or null | The sound it was derived from (a stem, an edit, a split half) |
| `split_id` | string or null | Shared by the stems one split wrote. Ends in `:part` if that split threw stems away |
| `artwork` | string or null | URL of its cover art, `/artwork/<FILE>.png` |
| `voice_id` | string or null | The saved voice that read it, when exactly one did |
| `qa` | object or null | The automatic quality check. See [Quality check](#quality-check). Null for sounds it never ran on |
| `mastering` | object or null | Set on a master. See [Master a sound](#master-a-sound) |
| `loop_points` | object or null | Where it repeats: `start_s` and `end_s`, in seconds. Playback jumps from `end_s` back to `start_s`. Null when it is not a loop |

### Quality check

Mirli checks every render from generate, speak, a story line and a voice
conversion, and every repair, before saving it. It does not check imports, stems, splits or
mixes, so their `qa` is null, as it is for sounds made before the check.

| Field | Type | Description |
|---|---|---|
| `verdict` | string | `pass`, `warn` or `fail` |
| `reasons` | string[] | What it found, failures first. For a dialogue, a fault in one line reads `line 2: silent` |
| `lufs` | number or null | Integrated loudness of the file |
| `true_peak_db` | number or null | True peak of the file, in dBTP |
| `overs`, `flat_tops`, `clicks` | integer | Samples over full scale, clipped runs, and sharp jumps |
| `silence` | number | Share of the model's output under -60 dBFS, 0 to 1 |
| `dc_offset` | number | Mean of the signal |
| `retried` | boolean | Present and true when a failed first take was replaced |
| `retry_reasons` | string[] | Why the first take failed |
| `speech` | object | For speech, when a transcription model is installed: `wer` (word error rate against the script, 0 is word for word), `lines_checked` and `model` |
| `version` | integer | Version of the thresholds |

A render fails when the model's output is silent or clipped, when the file's
true peak is above -0.5 dBTP, when samples go past full scale, or when the
file is louder than -8 LUFS. It warns on a true peak above -1 dBTP, loudness
above -12 or below -35 LUFS, more than 60% silence, DC offset and clicks. A
bell or a coin has a sharp attack, so clicks only ever warn.

Speech gets one more check when a transcription model (Qwen3-ASR) is
installed. Each line is transcribed on the CPU, so the voice model keeps the
GPU, and compared with the script. Half the words wrong or more fails as
garbled; a quarter or more warns. Lines under four words, stage directions in
brackets and numbers are not judged. The check listens to at most 60 seconds
of speech per request, about 15 seconds of extra work on a desktop CPU.

When the model's output is silent, clipped or garbled and the request did not set a
`seed`, Mirli throws that take away and renders once more with a new seed. If
the second take fails too, it is kept and marked, and the app shows a
"Silent", "Clipped", "Garbled" or "Too loud" label on it.

## List sounds

`GET /api/sounds`

Returns a page of library sounds, filtered and sorted.

| Name | Type | Required | Description |
|---|---|---|---|
| `?q` | string | No | Text search |
| `?tag` | string | No | One tag |
| `?favorite` | boolean | No | `true` for favourites only |
| `?model` | string | No | One model id |
| `?models` | string | No | Several model ids |
| `?session_id` | string | No | One session's sounds |
| `?project_id` | string | No | One project's sounds |
| `?parent_id` | string | No | Sounds derived from this one |
| `?voice_id` | string | No | Sounds one saved voice read alone: single-voice reads and conversions, not dialogues |
| `?source` | string | No | `app`, `api` or `mcp` |
| `?sort` | string | No | `newest`, `oldest`, `longest`, `shortest` or `name` |
| `?limit` | integer | No | 1 to 500. Default 100 |
| `?offset` | integer | No | Default 0 |

This request lists up to 20 sounds tagged `impact` that match "door":

```bash
curl "http://127.0.0.1:17494/api/sounds?q=door&tag=impact&limit=20"
```

A successful response is `200 OK` with the page and the total match count. The
example is abridged:

```jsonc
{
  "items": [
    {
      "id": "3f6c1b9e-2a4d-4f0e-9c1a-7b5d2e8f0a11",
      "name": "Door slam 01"
      // ...the rest of the sound object
    }
  ],
  "total": 1
}
```

| Status | Cause |
|---|---|
| `422` | A query value is out of range or not one of the allowed values |

## Get a sound

`GET /api/sounds/<SOUND_ID>`

Returns one sound.

| Name | Type | Required | Description |
|---|---|---|---|
| `<SOUND_ID>` | string | Yes | The sound's id |

This request reads one sound:

```bash
curl "http://127.0.0.1:17494/api/sounds/<SOUND_ID>"
```

A successful response is `200 OK` with the [sound object](#sound-object).

| Status | Cause |
|---|---|
| `404` | No sound has this id |

## Get a sound's word timings

`GET /api/sounds/<SOUND_ID>/words`

Returns when each word of a read is said. See
[Word timings](./API-SPEECH.md#word-timings).

## Find similar sounds

`GET /api/sounds/<SOUND_ID>/similar`

Lists the sounds in the library that [sound most like](./LIBRARY.md#find-similar-sounds) one of them, nearest first.
Sounds in the trash are left out.

| Name | Type | Required | Description |
|---|---|---|---|
| `limit` | integer | No | 1–100. Default 20 |
| `related` | `true`, `false` | No | Also list its own versions: what it was made from, and what was made from it. Default `false` |

```bash
curl "http://127.0.0.1:17494/api/sounds/<SOUND_ID>/similar?limit=5"
```

A successful response is `200 OK`:

| Field | Type | Description |
|---|---|---|
| `items` | object[] | Each has a `distance`, 0 for the same sound and never over 5, and the `sound` |
| `pending` | integer | Sounds not measured yet, and so not in `items`. A sound whose file is missing is in neither |
| `comparable` | boolean | `false` for a sound that is silent or can't be read |

Of any two of the effects the scale was made from, 7% are closer than 5.

| Status | Cause |
|---|---|
| `404` | No sound has this id, or it is in the trash |
| `422` | A query value is out of range |

## Update a sound

`PATCH /api/sounds/<SOUND_ID>`

Changes a sound's name, favourite flag, tags, project or loop points.

| Name | Type | Required | Description |
|---|---|---|---|
| `<SOUND_ID>` | string | Yes | The sound's id |
| `name` | string | No | New display name |
| `favorite` | boolean | No | Favourite flag |
| `tags` | string[] | No | Replaces the tags |
| `project_id` | string or null | No | The project to file it in. `null` takes it out; leaving the field out leaves the project unchanged |
| `loop_points` | object or null | No | `{ start_s, end_s }` in seconds, at least 0.05 apart and inside the sound. `null` clears them; leaving the field out leaves them unchanged |

This request renames a sound and marks it as a favourite:

```bash
curl -X PATCH "http://127.0.0.1:17494/api/sounds/<SOUND_ID>" \
  -H 'Content-Type: application/json' \
  -d '{"name": "Door slam 01", "favorite": true}'
```

A successful response is `200 OK` with the updated
[sound object](#sound-object).

Loop points are also written into the WAV file as a `smpl` chunk after the
audio, whose loop end is the last sample played, as the format defines it. A
sound without loop points has no `smpl` chunk.

| Status | Cause |
|---|---|
| `400` | `loop_points` are outside the sound or too close together |
| `404` | No sound has this id |

## Delete a sound

`DELETE /api/sounds/<SOUND_ID>`

Moves a sound to the [trash](./API-TRASH.md). It leaves every list and is
deleted for good, file included, after 30 days. With `?permanent=true` it
deletes the row and the file now; sounds derived from it are kept, and their
`parent_id` becomes `null`.

| Name | Type | Required | Description |
|---|---|---|---|
| `<SOUND_ID>` | string | Yes | The sound's id |
| `?permanent` | boolean | No | `true` deletes now, skipping the trash |

This request moves one sound to the trash:

```bash
curl -X DELETE -H 'X-Soundbox: 1' \
  "http://127.0.0.1:17494/api/sounds/<SOUND_ID>"
```

A successful response is `204 No Content`.

| Status | Cause |
|---|---|
| `404` | No sound has this id, or it is already in the trash |
| `409` | The sound is on a story's timeline, whether it is going to the trash or with `permanent=true`. `detail` names the story, for example: `This sound is on the timeline of the story "Gate scene". Remove it from that timeline first, then delete it.` |

## Upload a sound

`POST /api/sounds/upload`

Adds a WAV file from disk or a recording to the library. The body is the WAV
file itself, up to 256 MB, sent as `audio/wav` or `application/octet-stream`.

| Name | Type | Required | Description |
|---|---|---|---|
| `?name` | string | No | Display name. Default `Recording` |
| `?source` | string | No | `recording` (the default), `import` or `midi`. Stored as the sound's `model` |
| `?project_id` | string | No | The project to file it in |

This request uploads `footsteps.wav` as an import:

```bash
curl -X POST \
  "http://127.0.0.1:17494/api/sounds/upload?name=Footsteps&source=import" \
  -H 'Content-Type: audio/wav' \
  --data-binary @footsteps.wav
```

A successful response is `201 Created` with the new
[sound object](#sound-object).

| Status | Cause |
|---|---|
| `400` | The body is empty or is not a readable WAV |
| `413` | The body is larger than 256 MB |
| `422` | `source` is not one of the allowed values |

## Edit a sound

`POST /api/sounds/<SOUND_ID>/edit`

Writes a new sound derived from this one. The original is not changed, and the
new sound's `parent_id` points at it.

| Name | Type | Required | Description |
|---|---|---|---|
| `<SOUND_ID>` | string | Yes | The sound to edit |
| `op` | string | Yes | `trim`, `normalize`, `reverse`, `gain`, `highpass`, `lowpass`, `pitch`, `stretch`, `declip`, `declick` or `repair` |
| `start_s`, `end_s` | number | For `trim` | The range to keep, in seconds |
| `target_lufs` | number | For `normalize` | −40 to 0 |
| `gain_db` | number | For `gain` | −40 to 24 |
| `cutoff_hz` | number | For `highpass`, `lowpass` | Above 0, up to 20,000 |
| `semitones` | number | For `pitch` | −24 to 24 |
| `rate` | number | For `stretch` | Above 0.25, up to 4 |

`declip` rebuilds clipped peaks, `declick` removes clicks, and `repair` does
both. They hold the true peak at or below -1 dBTP, turning the whole sound down
if the rebuilt peaks need the room, and the new sound's `qa` is a fresh
[quality check](#quality-check). A clipped stretch longer than 12 ms, or a click
longer than 0.5 ms, is left alone.

This request keeps 0.2 s to 2.5 s of a sound:

```bash
curl -X POST "http://127.0.0.1:17494/api/sounds/<SOUND_ID>/edit" \
  -H 'Content-Type: application/json' \
  -d '{"op": "trim", "start_s": 0.2, "end_s": 2.5}'
```

A successful response is `201 Created` with the new
[sound object](#sound-object).

| Status | Cause |
|---|---|
| `400` | The edit cannot be made, for example a repair that finds nothing to repair |
| `404` | No sound has this id |

## Mix a sound's stems

`POST /api/sounds/<SOUND_ID>/stem-mix`

Renders a balance of a sound's stems to a new sound, whose `parent_id` points
at the original. The mix is not normalised: with every stem at 0 dB it is the
sum of the stems. If the sum would clip, the whole mix is turned down.

The mix is rendered during the request, and the server answers nothing else
until it is written. For a track of a few minutes this can take a minute or
more.

| Name | Type | Required | Description |
|---|---|---|---|
| `<SOUND_ID>` | string | Yes | The sound that was split |
| `stems` | object[] | Yes | 1 to 32 stems. A stem left out is not heard |
| `stems[].sound_id` | string | Yes | The stem's id. Its `parent_id` must be `<SOUND_ID>` |
| `stems[].gain_db` | number | No | −40 to 24. Default 0 |
| `stems[].muted` | boolean | No | Leave this stem out. Default `false` |
| `stems[].soloed` | boolean | No | With any stem soloed, only soloed stems are heard. Default `false` |

This request saves a mix without the vocals and with quieter drums:

```bash
curl -X POST "http://127.0.0.1:17494/api/sounds/<SOUND_ID>/stem-mix" \
  -H 'Content-Type: application/json' \
  -d '{
    "stems": [
      { "sound_id": "<VOCALS_ID>", "muted": true },
      { "sound_id": "<DRUMS_ID>", "gain_db": -6 },
      { "sound_id": "<BASS_ID>" }
    ]
  }'
```

A successful response is `201 Created` with the new
[sound object](#sound-object).

| Status | Cause |
|---|---|
| `400` | Every stem is muted, a sound is not a stem of this one, or a stem's file is missing |
| `404` | No sound has this id |
| `422` | A stem is listed twice, or a value is out of range |

## Download a sound's stems

`GET /api/sounds/<SOUND_ID>/stems.zip`

Returns the named stems as a zip with one WAV each, such as `vocals.wav`.

| Name | Type | Required | Description |
|---|---|---|---|
| `<SOUND_ID>` | string | Yes | The sound that was split |
| `?ids` | string | Yes | The stems' ids, separated by commas |

This request saves two stems:

```bash
curl -o stems.zip \
  "http://127.0.0.1:17494/api/sounds/<SOUND_ID>/stems.zip?ids=<VOCALS_ID>,<DRUMS_ID>"
```

A successful response is `200 OK` with `application/zip`.

| Status | Cause |
|---|---|
| `400` | `ids` is missing, a sound is not a stem of this one, or a stem's file is missing |
| `404` | No sound has this id |

## Clean up a recording

`POST /api/sounds/<SOUND_ID>/clean`

Starts a `clean` job that takes noise, hum and echo out of a recording of
speech, as a new sound. The original is not changed, and the new sound's
`parent_id` points at it. It keeps the length, sample rate and channels.

| Name | Type | Required | Description |
|---|---|---|---|
| `<SOUND_ID>` | string | Yes | The recording, up to 30 minutes long in stereo at 48 kHz, and less at a higher rate |
| `noise` | boolean | No | Background noise. Needs audio.cpp 0.8.0 or newer. Default `true` |
| `hum` | boolean | No | Mains hum at 50 or 60 Hz and its harmonics, in a recording of 3 seconds or more. Default `true` |
| `echo` | boolean | No | The echo of the room, in a recording of 1 second or more. Default `false` |

```bash
curl -X POST "http://127.0.0.1:17494/api/sounds/<SOUND_ID>/clean" \
  -H 'Content-Type: application/json' \
  -d '{"echo": true}'
```

A successful response is `202 Accepted` with a `job_id`. The finished job's
`result.sounds` holds the new sound's id, and `result.hum_hz` the hum that was
removed, or null. A job that finds nothing to do, such as one with only `hum`
on and no hum in the recording, fails and says why.

Removing noise downloads an 11 MB model the first time. `GET /api/clean` says
whether it is here, in `noise.installed` and `noise.size_bytes`, and whether
audio.cpp can run it: `noise.runtime` is `ready`, `missing` or `outdated`.

| Status | Cause |
|---|---|
| `400` | The recording is too long, or `noise` is on and this server does not allow local models or downloads |
| `404` | No sound has this id |
| `422` | `noise`, `hum` and `echo` are all false |

## Master a sound

`POST /api/sounds/<SOUND_ID>/master`

Starts a `master` job that writes a mastered copy as a new sound. The original
is not changed, and the new sound's `parent_id` points at it.

| Name | Type | Required | Description |
|---|---|---|---|
| `<SOUND_ID>` | string | Yes | The sound to master |
| `character` | string | No | `warm`, `balanced` (the default) or `bright` |
| `loudness` | string | No | `low` (-16 LUFS), `medium` (-14, the default) or `high` (-11) |

This request makes a warm, loud master:

```bash
curl -X POST "http://127.0.0.1:17494/api/sounds/<SOUND_ID>/master" \
  -H 'Content-Type: application/json' \
  -d '{"character": "warm", "loudness": "high"}'
```

A successful response is `202 Accepted` with a `job_id`. The finished job's
`result.sounds` holds the master's id. Its `mastering` field has:

| Field | Type | Description |
|---|---|---|
| `character`, `loudness` | string | The presets |
| `target_lufs` | number | The level the loudness preset aims for |
| `lufs` | number | Integrated loudness, in LUFS |
| `true_peak_db` | number | True peak, in dBTP. Never above -1 |
| `loudness_range` | number or null | Loudness range, in LU. Null under 3 seconds |
| `source_lufs` | number | Integrated loudness of the original |

The job fails when the sound is silent or shorter than 0.4 seconds.

`GET /api/master/presets` lists the presets: `characters`, `loudness` (each
with its `target_lufs`) and `ceiling_dbtp`.

| Status | Cause |
|---|---|
| `404` | No sound has this id |
| `422` | `character` or `loudness` is not one of the allowed values |

## Reveal a sound's file

`POST /api/sounds/<SOUND_ID>/reveal`

Opens the operating system's file manager on the server's machine, with the
sound's file selected.

| Name | Type | Required | Description |
|---|---|---|---|
| `<SOUND_ID>` | string | Yes | The sound's id |

This request shows one sound's file:

```bash
curl -X POST -H 'X-Soundbox: 1' \
  "http://127.0.0.1:17494/api/sounds/<SOUND_ID>/reveal"
```

A successful response is `204 No Content`.

| Status | Cause |
|---|---|
| `403` | The server's capabilities turn `reveal` off |
| `404` | No sound has this id |
| `501` | The machine has no file manager |

## List tags

`GET /api/tags`

Returns every tag in the library with the number of sounds that carry it. This
endpoint takes no parameters.

This request lists the tags:

```bash
curl http://127.0.0.1:17494/api/tags
```

A successful response is `200 OK` with the tags:

```json
[
  {
    "tag": "impact",
    "count": 12
  }
]
```

This endpoint returns only the common errors.

## Get a sound's audio

`GET /files/<SOUND_ID>.wav`

Returns the audio file. The response supports byte ranges, so a player can
seek.

| Name | Type | Required | Description |
|---|---|---|---|
| `<SOUND_ID>` | string | Yes | The sound's id |
| `?format` | string | No | `mp3`, `ogg` (Vorbis) or `opus` transcodes the file with `ffmpeg`, and caches the result |

This request saves a sound as MP3:

```bash
curl -o door.mp3 \
  "http://127.0.0.1:17494/files/<SOUND_ID>.wav?format=mp3"
```

A successful response is `200 OK` (or `206 Partial Content` for a range) with
`audio/wav`, `audio/mpeg` or `audio/ogg`. When `format=mp3` is asked for and `ffmpeg` is
missing, the response is the WAV with the header
`X-Soundbox-Format-Fallback: wav`. OGG and Opus are refused instead.

| Status | Cause |
|---|---|
| `400` | The file name contains a path, or `ogg` or `opus` was asked for and `ffmpeg` can't make it |
| `404` | No such file |
| `416` | The requested range is outside the file |

## Variation sets

A [variation set](./VARIATION-SETS.md) is an ordered list of sounds and how a game plays them:

| Field | Type | Description |
|---|---|---|
| `id` | string | |
| `name` | string | Up to 120 characters |
| `mode` | `shuffle`, `random`, `sequence` | `shuffle`, the default, never plays one twice in a row |
| `pitch_semitones` | number | Random pitch on each play, 0–12. Default 0 |
| `volume_db` | number | Random volume on each play, 0–12. Default 0 |
| `sounds` | object[] | In order, up to 200, without any in the trash. The list has `sound_ids` instead |
| `created_at`, `updated_at` | string | |

| Request | What it does |
|---|---|
| `GET /api/variation-sets` | Lists the sets, last changed first |
| `POST /api/variation-sets` | Makes one from `name`, and optionally `sound_ids` and the settings |
| `GET /api/variation-sets/<SET_ID>` | Gets one |
| `PATCH /api/variation-sets/<SET_ID>` | Changes what you send. `sound_ids` replaces the list |
| `POST /api/variation-sets/<SET_ID>/sounds` | Adds `sound_ids` at the end |
| `DELETE /api/variation-sets/<SET_ID>` | Deletes the set and keeps its sounds |

### Make variations

`POST /api/sounds/<SOUND_ID>/variants`

Makes variations of a sound up to 60 seconds long, without a model, and puts them in a set with it.

| Name | Type | Required | Description |
|---|---|---|---|
| `count` | integer | No | 1–16. Default 4 |
| `pitch_semitones` | number | No | The most each may move, 0–12. Default 1 |
| `volume_db` | number | No | The most each may move, 0–12. Default 2 |
| `tone_db` | number | No | Brighter or darker above 3 kHz by up to this much, 0–12. Default 3 |
| `seed` | integer | No | The same seed makes the same variations |
| `set_id` | string | No | Add them to this set rather than a new one |

A successful response is `201 Created` with the `set`, the `seed` and `variants`, each with its `sound` and the `change`
it got.

## Export presets

`GET /api/export-presets` · `POST /api/export-presets` ·
`PUT /api/export-presets/<PRESET_ID>` · `DELETE /api/export-presets/<PRESET_ID>`

A preset is the file format and naming an export uses.
[Export presets](./EXPORT-PRESETS.md) describes the built-in ones, which can't
be changed or deleted.

| Field | Type | Description |
|---|---|---|
| `id` | string | `godot`, `godot-music`, `unity`, `unreal`, `web`, `mobile`, or a custom preset's id. Set by the server |
| `name` | string | 1–60 characters, unique |
| `format` | string | `wav`, `ogg`, `opus` or `mp3` |
| `sample_rate` | integer | `22050`, `44100` or `48000`. Opus takes only `48000` |
| `bit_depth` | integer | `16` (default) or `24`. Used by WAV |
| `channels` | string | `source` (default), `mono` or `stereo` |
| `peak_db` | number or null | True-peak ceiling in dBTP, −24 to 0. Default −1; `null` for none |
| `naming` | string | File name with `{name}`, `{index}` or `{id}`. Default `{name}` |
| `name_case` | string | `keep` (default), `snake`, `kebab` or `pascal` |
| `built_in` | boolean | Set by the server |
| `docs` | string or null | The documentation a built-in follows |
| `problem` | string or null | In the list only: why this machine can't write the format |

`GET` answers with an array. `POST` takes `name` and the settings, and answers
`201 Created` with the preset. `PUT` takes the same body and replaces the
preset. `DELETE` answers `204 No Content`.

| Status | Cause |
|---|---|
| `400` | The preset is built in, or the name is taken |
| `404` | No preset has this id |
| `422` | A setting is out of range |

## Export sounds

`POST /api/sound-exports`

Converts sounds and writes them to one new folder with a
[`manifest.json`](./EXPORT-PRESETS.md#the-manifest). The request answers when
every file is written.

| Name | Type | Required | Description |
|---|---|---|---|
| `sound_ids` | string[] | Without `set_id` | 1–500 sound ids, in order |
| `set_id` | string | No | Export this [variation set](#variation-sets), or the `sound_ids` picked from it |
| `engine` | `godot`, `unity`, `unreal` or `null` | No | With `set_id`: the engine to write a [random-playback file](./VARIATION-SETS.md#export-a-set) for. Default: the one the preset is for |
| `preset_id` | string | One of the two | A preset to use |
| `settings` | object | One of the two | A preset's settings, for this export only |

This request exports two sounds for Godot:

```bash
curl -X POST -H "Content-Type: application/json" \
  -d '{"sound_ids": ["<SOUND_ID>", "<SOUND_ID>"], "preset_id": "godot"}' \
  http://127.0.0.1:17494/api/sound-exports
```

A successful response is `201 Created` with `id`, `folder` and `manifest_path`
(absolute paths on the server's machine) and the `manifest`.

| Status | Cause |
|---|---|
| `400` | The format needs `ffmpeg` and it is missing or lacks the encoder, the set is empty, or the engine can't take the format or that many sounds. Nothing is written |
| `404` | A sound, the set or the preset doesn't exist |
| `422` | Neither or both of `preset_id` and `settings`, or a setting is out of range |

`GET /api/sound-exports/<EXPORT_ID>/download` returns the folder as a ZIP, or
one file from it with `?file=<FILE>`.
`POST /api/sound-exports/<EXPORT_ID>/reveal` opens it in the file manager on
the server's machine, unless the server's capabilities turn `reveal` off.

## Batch

`POST /api/batch`

Queues [the same changes to many sounds](./BATCH.md).

| Name | Type | Required | Description |
|---|---|---|---|
| `sound_ids` | string[] | One of the two | 1–500 sounds |
| `folder` | string | One of the two | Full path of a folder on the server's machine. Takes the audio files directly in it, up to 500 |
| `repair` | boolean | No | Repair clicks and clipped peaks. Default `false` |
| `trim` | boolean | No | Cut silence from the start and end. Default `false` |
| `loudness_lufs` | number or null | No | −40 to −5. Default `null`, which leaves the level alone |
| `split` | object or null | No | Split into stems: `model` (default: an installed one) and `stems`, `{ "keep": ["vocals"], "rest": "discard" }` or with `"merge"`. Not with the three above |
| `save` | `library`, `files` | No | New library sounds, or a new folder of files. Default `library` |
| `preset_id` | string | With `files`, one of the two | An [export preset](#export-presets) |
| `settings` | object | With `files`, one of the two | A preset's settings, for this batch only |

```bash
curl -X POST -H "Content-Type: application/json" \
  -d '{"folder": "C:/game/raw", "trim": true, "loudness_lufs": -18, "save": "files", "preset_id": "godot"}' \
  http://127.0.0.1:17494/api/batch
```

A successful response is `202 Accepted` with the [job](./API-JOBS.md#job-object). Its `result` is there from the start
and fills in as the batch goes. It stays after a cancel. Get it from the job itself: the job list leaves it out.

| Field | Type | Description |
|---|---|---|
| `items` | object[] | One for each sound, in order |
| `sounds` | string[] | The ids of every new library sound |
| `export` | object or null | `id` and `folder` of the files, which the [export](#export-sounds) download and reveal endpoints take |

Each item has:

| Field | Type | Description |
|---|---|---|
| `name`, `sound_id` | string | The sound, or the file's name and `null` |
| `status` | string | `waiting`, `running`, `done`, `failed`, or `unchanged` when there was nothing to do |
| `error` | string or null | Why it failed |
| `sounds`, `files` | string[] | What it made: library ids, or file names in `folder` |
| `repaired` | integer | Clicks and peaks repaired |
| `trimmed_s` | number | Seconds cut |
| `lufs` | number or null | Loudness afterwards, when `loudness_lufs` was set. `null` for a sound under half a second |

The job ends as `done` even when some items failed.

| Status | Cause |
|---|---|
| `400` | A sound doesn't exist, the folder can't be read, has no audio or has more than 500 files, no separation model is installed, or the format needs `ffmpeg` |
| `403` | `folder` on a server whose `filesystem` capability is off |
| `404` | The preset doesn't exist |
| `422` | Nothing to do, or options that don't go together |
