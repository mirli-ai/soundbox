# Sound tools

Tools that make, split, find and delete sounds in the library, the two trash tools, and `search_docs`. A sound in a result carries an
absolute `path` to a WAV on the server's machine, a `url` under `/files/`, and its `id`, `name`, `model`, `prompt`,
`duration_s`, `sample_rate`, `channels`, `seed`, `tags` and `parent_id`.

| Tool | Description |
|---|---|
| [`mirli.generate`](#mirligenerate) | Render sounds from a text description |
| [`mirli.separate`](#mirliseparate) | Split a sound into stems |
| [`mirli.master`](#mirlimaster) | Master a song or mix |
| [`mirli.clean_speech`](#mirliclean_speech) | Take noise, hum and echo out of a recording |
| [`mirli.repair_sound`](#mirlirepair_sound) | Repair clipped peaks and clicks |
| [`mirli.make_variants`](#mirlimake_variants) | Make variations of a sound without a model |
| [`mirli.list_variation_sets`](#mirlilist_variation_sets) | List the sets a game plays at random |
| [`mirli.save_variation_set`](#mirlisave_variation_set) | Make or change a set |
| [`mirli.enhance_prompt`](#mirlienhance_prompt) | Rewrite a prompt for a sound model |
| [`mirli.list_models`](#mirlilist_models) | List models with licence and capabilities |
| [`mirli.list_sounds`](#mirlilist_sounds) | Search the library |
| [`mirli.get_sound`](#mirliget_sound) | Get one sound |
| [`mirli.find_similar_sounds`](#mirlifind_similar_sounds) | List the sounds most like one |
| [`mirli.delete_sound`](#mirlidelete_sound) | Move a sound to the trash |
| [`mirli.list_export_presets`](#mirlilist_export_presets) | List the export presets |
| [`mirli.export_sounds`](#mirliexport_sounds) | Write sounds to a folder in a preset's format |
| [`mirli.batch_sounds`](#mirlibatch_sounds) | Repair, trim, level, convert or split many sounds |
| [`mirli.list_trash`](#mirlilist_trash) | List what is in the trash |
| [`mirli.restore_from_trash`](#mirlirestore_from_trash) | Bring a sound, session or audiobook back |
| [`mirli.search_docs`](#mirlisearch_docs) | Search Mirli's documentation |

## Sounds

### `mirli.generate`

Renders one or more sounds from a text description, saves them to the library, and blocks until the audio is on disk.

| Argument | Type | Required | Description |
|---|---|---|---|
| `prompt` | string | Yes | Material, action and space. With `lyrics`, genre and instrumentation instead |
| `duration_s` | number | No | 0.5–300. Default `5.0` |
| `model` | string | No | Model id. Default: the loaded model, else the first installed one. A model that bills per render is used only when named |
| `negative_prompt` | string | No | What to avoid. Ignored by models without `supports.negative_prompt` |
| `seed` | integer | No | ≥ 0. Default random |
| `variations` | integer | No | 1–4 variations. Default `1` |
| `loop` | boolean | No | Make a seamless loop. `duration_s` must be at least 2. Not with `edit`. The result carries `loop_points`, and so does the WAV |
| `fit` | string | No | `start` returns exactly `duration_s`, beginning on the first sound. `end` returns exactly `duration_s`, with the music's ending at the end; it needs a music model, and a tempo in the prompt keeps the first beat on the start where it can. Not with `loop`, `edit` or a speech model |
| `tags` | string[] | No | Library tags |
| `lyrics` | string | No | Up to 4,000 characters to sing, e.g. `[verse]\nGame over`. Ignored by models without `supports.lyrics` |
| `track_name` | string | No | Track title, used only with `lyrics` |
| `source_sound_id` | string | No | Edit this sound instead of rendering fresh. The result's `parent_id` is this id |
| `edit` | `extend`, `cover`, `repaint` | No | The edit to apply to `source_sound_id` |
| `edit_options` | object | No | Options for the edit |

| `edit` | Result | `edit_options` |
|---|---|---|
| `extend` | The source continued to `duration_s`, which must exceed the source's length. The original stays intact at the start | None |
| `cover` | The source re-rendered in the style of `prompt` and `lyrics`, at the source's length | `cover_strength` 0–1; 1 stays close to the source |
| `repaint` | The span from `repaint_start_s` to `repaint_end_s` regenerated | `repaint_start_s` and `repaint_end_s` required; `repaint_mode` (`balanced`, `conservative`, `aggressive`) and `repaint_strength` 0–1 optional |

Example arguments:

```json title="mirli.generate arguments"
{
  "prompt": "heavy wooden door slamming in a stone corridor",
  "duration_s": 3,
  "variations": 2
}
```

**Result:** `sounds` (one per variation), `model` (the id used) and `elapsed_s`.

**Errors:**

- `duration_s` greater than the model's `max_duration_s`.
- `loop` with a `duration_s` under 2, with an `edit`, or on a take that came back under 2 seconds.
- A model whose `task` is not `gen`.
- An `edit` the model does not support. In the shipped catalogue the ACE-Step models support all three edits and
  lyrics; MiniMax Music 3 supports lyrics only.
- No model installed, or only models that bill per render and none named.
- The job failed, was cancelled, or ran past 15 minutes.

### `mirli.separate`

Splits a library sound into stems (vocals, drums, bass, other), saves each as its own sound, and blocks until the audio
is on disk.

| Argument | Type | Required | Description |
|---|---|---|---|
| `sound_id` | string | Yes | The sound to split |
| `model` | string | No | A model with `task: "sep"`. Default: an installed separator, preferring a loaded one |
| `stems` | string[] | No | Stems to keep, e.g. `["vocals"]`. Default all. A name no stem answers to is reported in the result |
| `rest` | `discard`, `merge` | No | What happens to the stems not named. `merge` sums them into one "rest" sound. Default `discard`; ignored without `stems` |

**Result:** `sounds` (the stems, each with `stem_name`), `model` and `elapsed_s`.

**Errors:** no separation model installed; no sound with that id; the job failed or was cancelled.

### `mirli.master`

Masters a song or mix in the library, saves it as a new sound, and blocks until the audio is on disk.

| Argument | Type | Required | Description |
|---|---|---|---|
| `sound_id` | string | Yes | The sound to master |
| `character` | `warm`, `balanced`, `bright` | No | Default `balanced` |
| `loudness` | `low`, `medium`, `high` | No | -16, -14 or -11 LUFS. Default `medium` |

**Result:** the master, with `mastering`: the presets, `lufs`, `true_peak_db` (never above -1), `loudness_range` and
`source_lufs`.

**Errors:** no sound with that id; the sound is silent or shorter than 0.4 seconds.

### `mirli.clean_speech`

Takes background noise, mains hum and room echo out of a recording of speech, saves it as a new sound, and blocks until
the audio is on disk. Made for speech, not music.

| Argument | Type | Required | Description |
|---|---|---|---|
| `sound_id` | string | Yes | The recording, up to 30 minutes long, or less above 48 kHz |
| `noise` | boolean | No | Background noise. Default `true` |
| `hum` | boolean | No | 50 or 60 Hz mains hum. Default `true` |
| `echo` | boolean | No | The echo of the room. Default `false` |

**Result:** the new sound, with `hum_hz`: the hum that was removed, or null.

**Errors:** no sound with that id; audio.cpp is missing or older than 0.8.0; `No hum found.` when only `hum` is on.

### `mirli.repair_sound`

Rebuilds clipped peaks and removes clicks in a library sound, without generating it again. The repaired version is a new
sound with `parent_id` set to the original, and the quality check runs on it.

| Argument | Type | Required | Description |
|---|---|---|---|
| `sound_id` | string | Yes | The sound to repair |
| `op` | `repair`, `declip`, `declick` | No | `declip` rebuilds clipped peaks, `declick` removes clicks, `repair` does both. Default `repair` |

**Result:** the new sound, with its `path` and `quality`.

**Errors:** `No sound with id <SOUND_ID>`; `No clipped peaks or clicks found.` when there is nothing to repair.

### `mirli.make_variants`

Makes variations of a library sound with small random changes of pitch, level and tone. No model is used. Each is a new
sound with `parent_id` set to the original, and they go into a [variation set](./VARIATION-SETS.md) with it.

| Argument | Type | Required | Description |
|---|---|---|---|
| `sound_id` | string | Yes | A sound up to 60 seconds long |
| `count` | integer | No | 1–16. Default 4 |
| `pitch_semitones` | number | No | The most each may move, 0–12. Default 1 |
| `volume_db` | number | No | The most each may move, 0–12. Default 2 |
| `tone_db` | number | No | Brighter or darker above 3 kHz by up to this much, 0–12. Default 3 |
| `seed` | integer | No | The same seed makes the same variations |
| `set_id` | string | No | Add them to this set rather than a new one |

**Result:** the `set`, the `seed`, and `variants`, each a sound with its `change`.

**Errors:** an unknown sound or set; a silent sound or one over 60 seconds; a set that would pass 200 sounds.

### `mirli.list_variation_sets`

Lists the variation sets, last changed first. Takes no arguments.

**Result:** an array of sets, each with its `id`, `name`, `mode`, `pitch_semitones`, `volume_db` and `sound_ids`.

### `mirli.save_variation_set`

Makes a set, or with `set_id` changes one. Only what you send changes.

| Argument | Type | Required | Description |
|---|---|---|---|
| `set_id` | string | No | The set to change |
| `name` | string | For a new set | Up to 120 characters |
| `sound_ids` | string[] | No | Every sound in the set, in order. Replaces the list |
| `mode` | `shuffle`, `random`, `sequence` | No | `shuffle`, the default, never plays one twice in a row |
| `pitch_semitones` | number | No | Random pitch on each play, 0–12. Default 0 |
| `volume_db` | number | No | Random volume on each play, 0–12. Default 0 |

**Result:** the set.

### `mirli.enhance_prompt`

Rewrites a vague prompt into one or more concrete ones for a sound model.

| Argument | Type | Required | Description |
|---|---|---|---|
| `prompt` | string | Yes | 1–2,000 characters |
| `n` | integer | No | 1–5 variations. Default `1` |
| `category` | `sfx`, `music` | No | Default `sfx` |
| `lyrics` | boolean | No | True when the prompt sets genre for a model that will sing lyrics |
| `model` | string | No | The id to generate with. The rewrite follows that model's prompting conventions |

**Result:** `variations` (the rewritten prompts) and `tags` (suggested library tags, for `generate`'s `tags`).

**Errors:** none. When the prompt assistant is off, or it fails, the tool returns a plain-text explanation instead of
JSON.

### `mirli.list_models`

Lists every model, generation and otherwise, with its status and licence. Takes no arguments.

**Result:** an array of models:

| Field | Description |
|---|---|
| `id`, `name`, `vendor`, `description` | Identity |
| `task` | `gen` (`generate`), `tts` (speech tools) or `sep` (`separate`) |
| `status` | Install and load state |
| `license`, `commercial_use` | Licence name, and `yes`, `no` or `conditional` |
| `max_duration_s`, `sample_rate` | Limits of the output |
| `gated` | Whether the download needs an access token |
| `supports` | Booleans: `negative_prompt`, `seed`, `lyrics`, `extend`, `cover`, `repaint` |
| `delivery` | Text-to-speech models only: each parameter's name, group, default, range or choices |
| `performance_tags` | Text-to-speech models only: the [performance tags](./PERFORMANCE-TAGS.md) a line can hold, such as `pause` or `laugh` |

`delivery` is read from audio.cpp's own parameter table. audio.cpp accepts unknown options without an error, so only
these names have an effect. The stdio bridge returns `supports` but not `task`, `description`, `gated` or `delivery`.

**Errors:** none.

### `mirli.list_sounds`

Searches the library.

| Argument | Type | Required | Description |
|---|---|---|---|
| `q` | string | No | Text to match in the prompt or name |
| `tag` | string | No | A library tag |
| `voice_id` | string | No | Only sounds read in this saved voice. A multi-voice dialogue is filed under no single voice |
| `limit` | integer | No | 1–100. Default `20` |

**Result:** an array of sounds.

**Errors:** none.

### `mirli.get_sound`

Gets one sound by id.

| Argument | Type | Required | Description |
|---|---|---|---|
| `sound_id` | string | Yes | The sound |

**Result:** the sound, with its absolute `path`.

**Errors:** `No sound with id <SOUND_ID>`.

### `mirli.find_similar_sounds`

Lists the sounds in the library [most like](./LIBRARY.md#find-similar-sounds) one of them, nearest first. It compares
the audio, not names or prompts, and needs no model.

| Argument | Type | Required | Description |
|---|---|---|---|
| `sound_id` | string | Yes | The sound |
| `limit` | integer | No | 1–100. Default 10 |
| `related` | boolean | No | Also list its own versions. Default `false` |

**Result:** `sounds`, each with its `distance`, 0 for the same sound and never over 5; and `pending`, how many sounds
have not been measured yet.

**Errors:** `No sound with id <SOUND_ID>`; a sound that is silent or can't be read.

### `mirli.delete_sound`

Moves a sound to the trash. It leaves the library and is deleted for good, file included, after 30 days.
`restore_from_trash` brings it back. Nothing over MCP deletes from the trash for good; the app's **Trash** page and
[`DELETE /api/trash`](./API-TRASH.md) do.

| Argument | Type | Required | Description |
|---|---|---|---|
| `sound_id` | string | Yes | The sound |

**Result:** `trashed` (the sound's id) and a `note` on how to restore it. Over the stdio bridge, the text
`Deleted <SOUND_ID>`; the sound still goes to the trash.

**Errors:** `No sound with id <SOUND_ID>`, also when it is already in the trash.

### `mirli.list_export_presets`

Lists the [export presets](./EXPORT-PRESETS.md), built-in and custom. Takes no arguments.

**Result:** an array of presets, each with its `id`, `name`, `format`, `sample_rate`, `bit_depth`, `channels`,
`peak_db`, `naming`, `name_case` and `problem`, which says why this machine can't write the format or is `null`.

### `mirli.export_sounds`

Converts library sounds with a preset and writes them to one new folder with a `manifest.json`. The library's own files
are untouched.

| Argument | Type | Required | Description |
|---|---|---|---|
| `sound_ids` | string[] | Without `set_id` | 1–500 sounds, in order |
| `preset` | string | Yes | A preset's id, such as `godot` |
| `set_id` | string | No | Export this [variation set](./VARIATION-SETS.md#export-a-set) |
| `engine` | `godot`, `unity`, `unreal` | No | With `set_id`: the engine to write a random-playback file for. Default: the preset's own |

**Result:** `folder`, `manifest_path` and `sounds`, each with its `id`, absolute `path` and `duration_s`. With a set, also
`helper_paths`, and `notes` on what is left to set up in the engine.

**Errors:** an unknown sound or preset, or a format that needs ffmpeg when it is missing.

### `mirli.batch_sounds`

Does the same to many library sounds, or to the audio files in a folder, and blocks until all are done. The originals
are untouched. See [Change many sounds at once](./BATCH.md).

| Argument | Type | Required | Description |
|---|---|---|---|
| `sound_ids` | string[] | Without `folder` | 1–500 sounds |
| `folder` | string | Without `sound_ids` | Absolute path. Folders inside it are not read |
| `repair` | boolean | No | Repair clicks and clipped peaks |
| `trim` | boolean | No | Cut silence from the start and end |
| `loudness_lufs` | number | No | −40 to −5 |
| `split` | boolean | No | Split into stems. Not with the three above |
| `stems` | string[] | No | With `split`: which to keep, such as `["vocals"]` |
| `preset` | string | No | Write files with this export preset, rather than new library sounds |

**Result:** `status`, `folder` (or `null`) and `items`, each with its `name`, `status`, `error`, and the `sounds` (`id`
and absolute `path`) or `files` (absolute paths) it made. Items also have `repaired`, `trimmed_s` and `lufs`.

**Errors:** nothing to do, an unknown sound or preset, a folder that can't be read, or a format that needs ffmpeg when it
is missing. A single file that fails is reported in its item.

### `mirli.list_trash`

Lists the sounds, sessions and audiobooks in the trash, newest first. Takes no arguments.

**Result:** `days` (how long the trash keeps things, 30) and `items`, each with `kind`, `id`, `name`, a `detail` line
such as `12 sounds` or `Jane Austen · 4 chapters`, `deleted_at`, `purge_at` (when it will be deleted for good) and
`size_bytes`. The same as [`GET /api/trash`](./API-TRASH.md#list-the-trash).

**Errors:** none.

### `mirli.restore_from_trash`

Brings one thing back from the trash as it was: a session with its sounds, a book with its chapters and voiced
audio. Sessions are moved to the trash from the app or the HTTP API; no MCP tool deletes one.

| Argument | Type | Required | Description |
|---|---|---|---|
| `kind` | `sound`, `session`, `book` | Yes | What it is |
| `id` | string | Yes | From `list_trash`, or the id that was deleted |

**Result:** `restored` (the id) and `kind`.

**Errors:** `No <KIND> <ID> in the trash.`

## Documentation

### `mirli.search_docs`

Finds the sections of Mirli's README and `docs/` that match a question. Needs no studio open.

| Argument | Type | Required | Description |
|---|---|---|---|
| `query` | string | Yes | 1–500 characters |
| `limit` | integer | No | 1–8. Default `4` |

**Result:** `sections`, each with `source` (the file), `heading` and `text` (cut at 4,000 characters). With no match,
an empty list and a `note`.

**Errors:** none.
