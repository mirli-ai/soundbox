# Voice and story tools

Tools that read text aloud and build stories. A story is a persistent script whose lines each carry a lane, a start
time and, once read, a sound. For the order an agent calls them in, see
[Sequence story calls](./AGENTS-STORY-CALLS.md).

| Tool | Description |
|---|---|
| [`mirli.list_voices`](#mirlilist_voices) | List saved voices |
| [`mirli.design_voice`](#mirlidesign_voice) | Make a voice from a description |
| [`mirli.speak`](#mirlispeak) | Read a line or a dialogue into one sound |
| [`mirli.create_story`](#mirlicreate_story) | Start a story |
| [`mirli.list_stories`](#mirlilist_stories) | List stories |
| [`mirli.get_story`](#mirliget_story) | Read a story |
| [`mirli.add_lines`](#mirliadd_lines) | Add lines, pauses or sounds |
| [`mirli.update_line`](#mirliupdate_line) | Edit or move a line |
| [`mirli.speak_story`](#mirlispeak_story) | Read every silent line |
| [`mirli.delete_line`](#mirlidelete_line) | Delete a line |
| [`mirli.split_line`](#mirlisplit_line) | Split a voiced line in two |
| [`mirli.export_story`](#mirliexport_story) | Mix a story to one sound |
| [`mirli.attach_video`](#mirliattach_video) | Put a video behind a story |
| [`mirli.get_video_frames`](#mirliget_video_frames) | Look at the video |
| [`mirli.add_markers`](#mirliadd_markers) | Mark moments on the timeline |
| [`mirli.remove_marker`](#mirliremove_marker) | Remove a marker |
| [`mirli.export_video`](#mirliexport_video) | Write the video with the story as its sound |

## Shared behaviour

**Model selection.** `speak` and `speak_story` choose a model for each line, first match wins:

| Order | Model | When |
|---|---|---|
| 1 | The `model` argument | Passed |
| 2 | The line's voice's `model_id` | That model is installed |
| 3 | A ready text-to-speech model, preferring the loaded one; never one that bills per read | Otherwise |

A line that falls to order 3 although its voice has a model gets an entry in the result's `notes`.

**Delivery.** `delivery` is an object of parameter names to values, taken from the model's `delivery` list in
`list_models`. Unknown names are ignored without an error. The narrowest level wins:

| Set on | Applies to |
|---|---|
| `create_story` | Every line without its own |
| `add_lines`, per line | That line |
| `update_line` | That line; `{}` returns it to the story's |
| `speak` | The whole read |

Changing a delivery does not re-read a line.

**Performance tags.** A line's `text` can hold `[pause]`, `[pause 1.5s]` and the tags in the model's
`performance_tags` list, such as `[laugh]` or `[sigh]`. Tags the model cannot perform are taken out, never read
aloud, and named in the result's `notes`. See [Add pauses and sounds to a line](./PERFORMANCE-TAGS.md).

**Story summary.** `create_story`, `add_lines`, `speak_story`, `delete_line`, `split_line`, `remove_track` and
`open_in_studio` return `story_id`, `title`, `lines`, `pauses`, `voiced`, `tracks` (when more than one), `duration_s`,
`delivery` (when set) and `open_in_studio`, a URL that opens the story in the app.

**Errors.** Every story tool fails with `No story with id <STORY_ID>` or `No line with id <LINE_ID>` for an unknown id.

## Voices

### `mirli.list_voices`

Lists the saved voices a line can be cast to. With no arguments it lists them all; with several, a voice must match
every one. A voice with an attribute unset never matches a filter on it.

| Argument | Type | Required | Description |
|---|---|---|---|
| `gender` | string | No | `female`, `male` or `neutral` |
| `age` | string | No | `child`, `teen`, `young_adult`, `middle_aged` or `senior` |
| `accent` | string | No | Such as `British`. Case is ignored |
| `language` | string | No | A language code, such as `en` |
| `use_case` | string | No | One of the [use cases](./API-VOICES.md#voice-attributes) |
| `tag` | string | No | One free tag. Case is ignored |

**Result:** an array of voices with `id`, `name`, `kind`, `model_id` (the model the voice was made on), `notes`, `tags`
and `attributes`.

**Errors:** a value that is not one of those listed.

### `mirli.design_voice`

Makes a voice from a written description, in two calls. The first takes a `description`, blocks while the takes are
read, and returns them. The second takes the `take_id` to keep and a `name`, and saves it as a clone whose clip is the
take. Needs a model with `voice_design` in `list_models`.

| Argument | Type | Required | Description |
|---|---|---|---|
| `description` | string | To make takes | The voice in words, up to 500 characters |
| `text` | string | No | What the takes say, up to 600 characters, in a language the model speaks. Default: the model's sample line |
| `model` | string | No | The model that designs the voice. Default: a ready one |
| `count` | integer | No | 1–5 takes. Default `3` |
| `seed` | integer | No | The first take's seed; the others count up. Default: random |
| `take_id` | string | To save | A take from an earlier call |
| `name` | string | With `take_id` | The voice's name, up to 120 characters |
| `model_id` | string | No | With `take_id`, the model the voice speaks through. Default: the one that designed it, or a ready cloning model when that one cannot clone |

**Result:** for takes, `model`, `license`, `commercial_use`, `text` and `takes`, each with `take_id`, `path`, `seed` and
`duration_s`. For a save, `voice_id`, `name`, `model_id` and `notes`, which holds the description.

Takes are not in the library. One is deleted an hour after it was made or last read, and all of them when Mirli
restarts.

**Errors:** no model that designs voices ready; the model cannot design one; no usable take; the take is gone; no
cloning model ready for a designer that cannot clone.

### `mirli.speak`

Reads one line, or a dialogue, into one finished sound in the library, and blocks until the audio is on disk.

| Argument | Type | Required | Description |
|---|---|---|---|
| `lines` | `{ text, voice_id?, speaker? }[]` | Yes | 1–200 lines. `text` is 1–20,000 characters, `speaker` up to 80. Different `voice_id`s make a dialogue |
| `model` | string | No | One text-to-speech model for every line. See [Shared behaviour](#shared-behaviour) |
| `gap_s` | number | No | Silence between lines, 0–5. Default `0.4` |
| `name` | string | No | The sound's name in the library, up to 200 characters |
| `delivery` | object | No | How the read is performed |
| `word_timings` | boolean | No | Also return [when each word is said](./API-SPEECH.md#word-timings). Needs the Qwen3 Forced Aligner model |

**Result:** an array of sounds, each with `models` (lines per model id) when the read spanned model families, and
`notes`. With `word_timings`, also `words` and `untimed_lines`.

**Errors:** no text-to-speech model ready; the read failed.

## Stories

### `mirli.create_story`

Creates an empty story.

| Argument | Type | Required | Description |
|---|---|---|---|
| `title` | string | No | The story's title, up to 200 characters |
| `delivery` | object | No | The default delivery for every line |

**Result:** the story summary.

**Errors:** none.

### `mirli.list_stories`

Lists stories, most recently worked on first.

| Argument | Type | Required | Description |
|---|---|---|---|
| `limit` | integer | No | 1–200. Default `20` |

**Result:** an array of stories.

**Errors:** none.

### `mirli.get_story`

Reads a story with every line and every touched lane.

| Argument | Type | Required | Description |
|---|---|---|---|
| `story_id` | string | Yes | The story |

**Result:** the story's fields, `open_in_studio`, `tracks` (each touched lane's mix and device chain) and `lines`. Each
line has `id`, `kind`, `position`, `text`, `speaker`, `voice_id`, `track_index`, `start_s`, `duration_s`,
`trim_start_s`, `muted`, `gain_db`, `voiced`, `sound_id`, its own `delivery` when set, and `midi` for a clip placed
from the studio's MIDI panel (notes, tempo, instrument, cover prompt and strength, dry or cover, `take_id`). MIDI notes
are read-only over MCP.

**Errors:** `No story with id <STORY_ID>`.

### `mirli.add_lines`

Appends lines to a story.

| Argument | Type | Required | Description |
|---|---|---|---|
| `story_id` | string | Yes | The story |
| `lines` | object[] | Yes | 1–200 entries |

Each entry is one of three kinds, and any kind takes `track_index` (−16 to 16, default `0`) and `start_s` (≥ 0):

| Kind | Fields |
|---|---|
| Spoken line | `text` (up to 20,000 characters), `speaker` (up to 80), `voice_id`, `delivery` |
| Pause | `kind: "pause"`, `duration_s` (0–600) |
| Library sound | `sound_id` |

An entry without `start_s` starts where its track's last clip ends. A spoken line has no length until it is read.

Example arguments, two cast lines with a pause between them:

```json title="mirli.add_lines arguments"
{
  "story_id": "<STORY_ID>",
  "lines": [
    {
      "speaker": "Guard",
      "voice_id": "<GUARD_VOICE_ID>",
      "text": "Who goes there?"
    },
    { "kind": "pause", "duration_s": 0.6 },
    {
      "speaker": "Thief",
      "voice_id": "<THIEF_VOICE_ID>",
      "text": "Just the wind."
    }
  ]
}
```

`<STORY_ID>` comes from `create_story`; the voice ids come from `list_voices`.

**Result:** `added` (the count) and the story summary.

**Errors:** `No story with id <STORY_ID>`.

### `mirli.update_line`

Changes one line. Changing `text` or `delivery` does not re-read it.

| Argument | Type | Required | Description |
|---|---|---|---|
| `line_id` | string | Yes | The line |
| `text` | string | No | New words, up to 20,000 characters |
| `speaker`, `voice_id` | string or null | No | Recast. `speaker` is up to 80 characters |
| `track_index` | integer | No | −16 to 16 |
| `start_s` | number | No | Position on the timeline, ≥ 0 |
| `muted` | boolean | No | |
| `gain_db` | number | No | −40 to 24 |
| `duration_s` | number | No | How much of the clip plays, 0–600 |
| `trim_start_s` | number | No | How far into the source the clip begins, ≥ 0 |
| `delivery` | object | No | Overrides the story's; `{}` removes the override |

**Result:** the line, in the same shape as in `get_story`.

**Errors:** `No line with id <LINE_ID>`.

### `mirli.speak_story`

Reads every line that has no audio yet, one line at a time, and blocks until all are read.

| Argument | Type | Required | Description |
|---|---|---|---|
| `story_id` | string | Yes | The story |
| `model` | string | No | One model for every line. See [Shared behaviour](#shared-behaviour) |
| `regenerate` | boolean | No | Also re-read lines that have audio. Default `false` |

**Result:** `read` (the count), `models` (lines per model id), `notes`, and the story summary.

**Errors:** a read failed, or ran past 15 minutes for one line.

### `mirli.delete_line`

Removes one line from its story. The sound it used stays in the library.

| Argument | Type | Required | Description |
|---|---|---|---|
| `line_id` | string | Yes | The line |

**Result:** the story summary.

**Errors:** `No line with id <LINE_ID>`.

### `mirli.split_line`

Cuts a voiced line into two clips. The text stays with the first.

| Argument | Type | Required | Description |
|---|---|---|---|
| `line_id` | string | Yes | The line |
| `at_s` | number | Yes | Seconds into the clip as it plays, after any trim. Greater than 0 |

**Result:** `halves` (the two lines) and the story summary.

**Errors:** the line has not been read yet; `at_s` falls outside the clip; the line's audio is missing.

### `mirli.export_story`

Mixes the arrangement to one sound, honouring each clip's position, trim, gain and mute, and blocks until it is on
disk. Devices on the lanes are applied, except bypassed ones.

| Argument | Type | Required | Description |
|---|---|---|---|
| `story_id` | string | Yes | The story |
| `mastering` | object | No | `character` and `loudness`, as in [`mirli.master`](./MCP-SOUNDS.md#mirlimaster). Masters the mix too |
| `captions` | string | No | `srt` or `vtt`: also return the spoken lines as captions, timed to the new sound |
| `speaker_names` | boolean | No | Put speaker names in the captions. Default `true` |
| `stems` | boolean | No | Instead of a sound, write every heard lane as a full-length WAV, and their mix, in one zip. Not with `mastering` or `captions` |
| `without_original` | boolean | No | With `stems`, export although the video's own sound is not on the timeline yet. Default `false` |

**Result:** the new sound and `open_in_studio`. With `captions`, also `captions`: its `format`, a suggested
`filename`, and the file's text in `content`. Save `content` to write the file. With `mastering`,
the sound is the master and its `parent_id` is the plain mix. With `stems`: the zip's `path`, the `files` in it,
`duration_s`, `size_bytes` and `url`, where the server offers it for a day. The zip stays in `exports/stems` in the data
folder, and takes up space, until you delete it.

**Errors:** the export failed or produced no audio; `captions` was asked for and no spoken line is heard;
with `stems`, the video's own sound is not on the timeline yet.

## Video

Story time is video time: a clip at `start_s` 4.2 is heard 4.2 seconds into the picture. For the order to call these in,
see [Score a video](./AGENTS-STORY-CALLS.md#score-a-video).

### `mirli.attach_video`

Copies a video from the server's computer behind a story, and replaces the one that was there. Its own sound goes on a
free lane at 0:00, named *Original sound*, or on the replaced video's lane with its mix. Other clips and the markers stay.

| Argument | Type | Required | Description |
|---|---|---|---|
| `story_id` | string | Yes | The story |
| `path` | string | Yes | Full path to an MP4, MOV, WebM or MKV file, up to 15 minutes and 2 GB |

**Result:** `video` (name, length, size, frame rate, and `audio`), `markers` and `open_in_studio`. `audio` is `pending`
on a computer without ffmpeg: the sound is added the next time the story is open in the studio.

**Errors:** the path is not a full path, or not a video; the video is too long or too large.

### `mirli.get_video_frames`

Returns stills as images, each after a line with its time.

| Argument | Type | Required | Description |
|---|---|---|---|
| `story_id` | string | Yes | The story |
| `times` | number[] | No | Up to 12 times in seconds. Default: eight spread over the video |
| `width` | integer | No | 160 to 1280 pixels. Default 640 |

**Errors:** the story has no video; there is no ffmpeg on the computer and the story is not open in the studio.

### `mirli.add_markers`

| Argument | Type | Required | Description |
|---|---|---|---|
| `story_id` | string | Yes | The story |
| `markers` | object[] | Without `at_cuts` | 1 to 200, each `at_s` in seconds and an optional `name` of up to 80 characters |
| `at_cuts` | boolean | No | Mark every cut in the story's video that has no marker yet. The story has to be open in the studio, which reads the frames |
| `sensitivity` | number | No | With `at_cuts`, 0 to 100. Higher finds more. Default 50 |

**Result:** `added`, each marker with its `id`. `mirli.get_story` lists them too.

**Errors:** the story would have more than 500 markers; with `at_cuts`, the story has no video or is not open in the
studio.

### `mirli.remove_marker`

| Argument | Type | Required | Description |
|---|---|---|---|
| `story_id` | string | Yes | The story |
| `marker_id` | string | Yes | The marker |

**Result:** `removed`, the marker's id.

### `mirli.export_video`

Writes the video with the story's mix as its sound, and blocks until it is on disk. The picture is copied untouched and
keeps its length.

| Argument | Type | Required | Description |
|---|---|---|---|
| `story_id` | string | Yes | The story |
| `mastering` | object | No | `character` and `loudness`, as in [`mirli.master`](./MCP-SOUNDS.md#mirlimaster) |
| `without_original` | boolean | No | Export although the video's own sound is not on the timeline yet. Default `false` |

**Result:** the file's `path`, `duration_s`, `size_bytes` and `open_in_studio`.

**Errors:** the story has no video; its own sound is not on the timeline yet; the export failed.
