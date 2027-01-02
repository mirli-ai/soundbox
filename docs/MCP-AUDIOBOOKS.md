# Audiobook tools

Tools for audiobooks: import a manuscript, cast it, fix its text, voice it, put beds under it, and master and
export it. A book is a list of chapters, and each chapter is a story, so the [story](./MCP-STORIES.md#stories) and
[arrangement](./MCP-STUDIO.md#arrangement) tools work on a chapter too; its `story_id` is in every book result.
[Make an audiobook](./AUDIOBOOKS.md) describes the same work in the app.

| Tool | Description |
|---|---|
| [`mirli.create_audiobook`](#soundboxcreate_audiobook) | Start an empty book |
| [`mirli.import_manuscript`](#soundboximport_manuscript) | Make a book from a file, text or web page |
| [`mirli.list_audiobooks`](#soundboxlist_audiobooks) | List books |
| [`mirli.get_audiobook`](#soundboxget_audiobook) | Read a book, and a chapter's paragraphs |
| [`mirli.delete_audiobook`](#soundboxdelete_audiobook) | Move a book to the trash |
| [`mirli.set_character_voice`](#soundboxset_character_voice) | Give a character, or the narrator, a voice |
| [`mirli.add_pronunciation`](#soundboxadd_pronunciation) | Say how a word is read |
| [`mirli.edit_paragraph`](#soundboxedit_paragraph) | Change one paragraph |
| [`mirli.cast_paragraphs`](#soundboxcast_paragraphs) | Give paragraphs to a character |
| [`mirli.lock_paragraphs`](#soundboxlock_paragraphs) | Lock or unlock paragraphs |
| [`mirli.split_paragraph`](#soundboxsplit_paragraph) | Split a paragraph in two |
| [`mirli.merge_paragraphs`](#soundboxmerge_paragraphs) | Join a paragraph with the next |
| [`mirli.find_replace`](#soundboxfind_replace) | Find and replace across a book |
| [`mirli.add_chapter`](#soundboxadd_chapter) | Add a chapter |
| [`mirli.edit_chapter`](#soundboxedit_chapter) | Rename, change the kind of, or exclude a chapter |
| [`mirli.move_chapter`](#soundboxmove_chapter) | Move a chapter |
| [`mirli.delete_chapter`](#soundboxdelete_chapter) | Delete a chapter for good |
| [`mirli.render_audiobook`](#soundboxrender_audiobook) | Voice a book, a chapter or paragraphs |
| [`mirli.add_bed`](#soundboxadd_bed) | Put music, ambience or a sound effect under a chapter |
| [`mirli.master_and_export_audiobook`](#soundboxmaster_and_export_audiobook) | Master and write the finished files |

## Shared behaviour

These tools call the [audiobook HTTP API](./API-AUDIOBOOKS.md) inside the server, so they validate exactly as the app
does, and a refusal comes back as a tool error with the route's own message, such as `Book not found`.

A typical run: `import_manuscript`, then `set_character_voice` for the narrator and each character, then
`add_pronunciation` for names, `render_audiobook`, `add_bed`, and `master_and_export_audiobook`. To tidy the text
first, use `edit_paragraph`, `find_replace`, `split_paragraph` and `merge_paragraphs`. Prefer these to
[`update_line`](./MCP-STORIES.md#soundboxupdate_line) on a book: they keep its status and cast right.

**Book result:** `create_audiobook`, `import_manuscript` and `get_audiobook` return the book as `book_id`, `title`,
`author`, `narrator`, `language`, `settings`, `stats`, `chapters` (each `chapter_id`, `story_id`, `title`, `kind`,
`included`, `status`, `paragraphs`, `voiced` and `duration_s`), `characters` (each `character_id`, `name`,
`voice_id` and `model_id`) and `open_in_app`, a link to the book in the app.

A character can be named by its name, one of its aliases, or its id. `narrator` means the narrator.

Three tools wait before they answer: `render_audiobook`, `add_bed` with a `prompt`, and
`master_and_export_audiobook`. They send [progress notifications](./MCP-CONNECT.md#progress-and-timeouts) while
they wait.

## Books

### `mirli.create_audiobook`

Creates an empty book with one chapter. To start from a manuscript, use `import_manuscript` instead.

| Argument | Type | Required | Description |
|---|---|---|---|
| `title` | string | Yes | 1–300 characters |
| `author` | string | No | Up to 300 characters |
| `narrator` | string | No | The credited narrator's name, for the credits and metadata |
| `language` | string | No | BCP 47, such as `en`. Default `en` |
| `model_id` | string | No | The book's default text-to-speech model, from `list_models` |
| `narrator_voice_id` | string | No | The narrator's voice, from `list_voices` |
| `cast_mode` | `single`, `multi` | No | `single`: the narrator reads everything. `multi`: characters get their own voices |

**Result:** the book. See [Shared behaviour](#shared-behaviour).

**Errors:** none beyond validation.

### `mirli.import_manuscript`

Turns a manuscript into a book. Chapters are detected, front and back matter marked, and the cover and metadata kept
where the file has them, as the app's import does.

| Argument | Type | Required | Description |
|---|---|---|---|
| `path` | string | One of three | An absolute path to an `.epub`, `.pdf`, `.docx`, `.txt`, `.md`, `.markdown`, `.html`, `.htm` or `.xhtml` file, up to 200 MB. Network (UNC) paths are not read |
| `text` | string | One of three | The manuscript itself, up to 5,000,000 characters |
| `url` | string | One of three | A web page or document to fetch. Only public addresses; see [Preview a web page](./API-AUDIOBOOKS.md#preview-a-web-page) |
| `format` | `txt`, `md`, `html` | No | How to read `text`. Default plain text, whose chapters are split on headings |
| `title`, `author` | string | No | Override what the file says |
| `model_id`, `narrator_voice_id`, `cast_mode` | | No | As for `create_audiobook` |

Example arguments, a book from an EPUB:

```json title="mirli.import_manuscript arguments"
{
  "path": "/home/me/books/lighthouse.epub",
  "narrator_voice_id": "<VOICE_ID>",
  "cast_mode": "multi"
}
```

**Result:** the book, plus `warnings` from the parser, such as pages with no text layer.

**Errors:** not exactly one of `path`, `text` and `url`; a relative path; a file type Mirli does not import; no file
at the path; a file over 200 MB; and the import's own errors, such as a DRM-protected file or a private address.

### `mirli.list_audiobooks`

Lists every book with how much of it is voiced. Takes no arguments. Books in the trash are left out.

**Result:** `books`, each with `book_id`, `title`, `author`, `stats` and `open_in_app`.

**Errors:** none.

### `mirli.get_audiobook`

Reads a book's chapters, cast and progress. With `chapter_id`, also that chapter's paragraphs.

| Argument | Type | Required | Description |
|---|---|---|---|
| `book_id` | string | Yes | The book |
| `chapter_id` | string | No | Include this chapter's paragraphs |
| `offset` | integer | No | First paragraph to return. Default `0` |
| `limit` | integer | No | 1–500. Default `100` |

**Result:** the book. With `chapter_id`, also `total_paragraphs`, `offset` and `paragraphs`, each with
`paragraph_id`, `text`, `kind`, `character_id` (`null` for the narrator), `status` (`unvoiced`, `voiced`, `stale` or
`locked`), `locked`, `is_heading`, `start_s` and `duration_s`. Only the narration is listed, not bed clips.

**Errors:** `Book not found`; `Chapter not found`.

### `mirli.delete_audiobook`

Moves a book to the trash with its chapters and voiced audio. It leaves `list_audiobooks` and is deleted for good
after 30 days. [`restore_from_trash`](./MCP-SOUNDS.md#soundboxrestore_from_trash) with `kind` `book` brings it back.

| Argument | Type | Required | Description |
|---|---|---|---|
| `book_id` | string | Yes | The book |

**Result:** `trashed` (the book's id), `title` and a `note` on how to restore it.

**Errors:** `No audiobook with id <BOOK_ID>`.

## Cast and pronunciation

### `mirli.set_character_voice`

Gives a character a voice. Every paragraph of theirs follows, and voiced ones become `stale`.

| Argument | Type | Required | Description |
|---|---|---|---|
| `book_id` | string | Yes | The book |
| `character` | string | Yes | A name, alias or id. `narrator` sets the book's narrator voice instead |
| `voice_id` | string or null | Yes | A voice from `list_voices`, or `null` to clear it |
| `model_id` | string or null | No | Read this character on another model. Usually leave it off: a voice has its own. With `narrator`, it sets the book's default model |
| `create` | boolean | No | Add the character if the book has none by that name. Default `false` |

**Result:** for a character, `created` and the `character`; for the narrator, `character: "narrator"`, `voice_id` and
the book.

**Errors:** `No character '<NAME>' in this book. Known: <NAMES>. Pass create: true to add one.`

### `mirli.add_pronunciation`

Adds a rule for how a word or phrase is read. Rules apply top to bottom and the first match wins. Paragraphs the rule
changes become `stale`.

| Argument | Type | Required | Description |
|---|---|---|---|
| `term` | string | Yes | The word or phrase as written, 1–200 characters |
| `replacement` | string | Yes | The respelling, or the phoneme string for `ipa` and `cmu`. 1–500 characters |
| `kind` | `alias`, `ipa`, `cmu` | No | Default `alias`. IPA and CMU work only where the model supports phonemes |
| `case_sensitive` | boolean | No | Default `false` |
| `whole_word` | boolean | No | Default `true` |
| `book_id` | string | No | The book the rule belongs to. Omit for a rule all speech except calls uses: reads, stories and every book |

**Result:** the `rule`, and `scope`: `book` or `global`.

**Errors:** `Book not found`.

## Paragraphs

### `mirli.edit_paragraph`

Changes one paragraph. New text marks a voiced paragraph `stale`. A locked paragraph keeps its take.

| Argument | Type | Required | Description |
|---|---|---|---|
| `book_id` | string | Yes | The book |
| `paragraph_id` | string | Yes | From `get_audiobook` with a `chapter_id` |
| `text` | string | No | The whole new text, up to 20,000 characters |
| `character` | string or null | No | Who reads it: a name, alias or id, or `narrator` |
| `locked`, `is_heading` | boolean | No | |

**Result:** `paragraph`, with `paragraph_id`, `text`, `character_id`, `locked` and `is_heading`.

**Errors:** none of the four fields given; an unknown character (the error lists the book's); `Paragraph not found`.

### `mirli.cast_paragraphs`

Has a character read these paragraphs, which take that character's voice.

| Argument | Type | Required | Description |
|---|---|---|---|
| `book_id` | string | Yes | The book |
| `paragraph_ids` | string[] | Yes | 1–5,000 paragraphs |
| `character` | string or null | Yes | A name, alias or id, or `narrator` |

**Result:** `changed` (how many), `character_id`, and a `note` when the narrator reads them.

**Errors:** an unknown character, with the names the book has; add one with `set_character_voice` and `create: true`.

### `mirli.lock_paragraphs`

Locks paragraphs so rendering, find and replace, and re-voicing leave them alone, or unlocks them.

| Argument | Type | Required | Description |
|---|---|---|---|
| `book_id` | string | Yes | The book |
| `paragraph_ids` | string[] | Yes | 1–5,000 paragraphs |
| `locked` | boolean | No | Default `true`. `false` unlocks |

**Result:** `changed` and `locked`.

**Errors:** `Paragraph not found`.

### `mirli.split_paragraph`

Splits a paragraph's text in two. The new paragraph keeps the reader. It works on text, so unlike
[`split_line`](./MCP-STORIES.md#soundboxsplit_line), which cuts a clip at a time, it works on a paragraph that is not
voiced yet.

| Argument | Type | Required | Description |
|---|---|---|---|
| `book_id` | string | Yes | The book |
| `paragraph_id` | string | Yes | The paragraph |
| `before` | string | One of two | The words that start the second paragraph, 1–2,000 characters |
| `at` | integer | One of two | A character offset, 1 or more |

**Result:** `first` and `second`, each a paragraph as `edit_paragraph` returns it.

**Errors:** neither `before` nor `at`; `before` text that is not in the paragraph (the error quotes the paragraph); text
where the paragraph already starts; a locked paragraph; a pause.

### `mirli.merge_paragraphs`

Joins a paragraph and the one after it into one paragraph.

| Argument | Type | Required | Description |
|---|---|---|---|
| `book_id` | string | Yes | The book |
| `paragraph_id` | string | Yes | The first of the two |

**Result:** `paragraph` (the joined one), `removed_id` (the one that went) and `split_at`, the offset where the second
began.

**Errors:** `Paragraph not found`; no paragraph after it; either of the two is a pause, not a spoken paragraph.

### `mirli.find_replace`

Replaces text across a book, or some of its chapters. Locked paragraphs are skipped and counted.

| Argument | Type | Required | Description |
|---|---|---|---|
| `book_id` | string | Yes | The book |
| `find` | string | Yes | 1–1,000 characters |
| `replace` | string | Yes | Up to 1,000 characters. Empty removes the match |
| `chapter_ids` | string[] | No | Only these chapters. Default the whole book |
| `case_sensitive`, `whole_word` | boolean | No | Default `false` |
| `dry_run` | boolean | No | Count the matches without changing anything |

**Result:** `matches`, `paragraphs` (how many changed or would change), `skipped_locked`, `skipped_matches`, `changed`
(each `chapter_id` and `segment_id`) and `dry_run`.

**Errors:** `Book not found`.

## Chapters

### `mirli.add_chapter`

Adds a chapter, empty or from text.

| Argument | Type | Required | Description |
|---|---|---|---|
| `book_id` | string | Yes | The book |
| `title` | string | Yes | 1–300 characters |
| `text` | string | No | Up to 2,000,000 characters, split into paragraphs the way an import is |
| `position` | integer | No | 0 is first. Default the end |

**Result:** `chapter_id`, `story_id` and `title`.

**Errors:** `Book not found`.

### `mirli.edit_chapter`

Changes a chapter's title, kind, or whether it is included.

| Argument | Type | Required | Description |
|---|---|---|---|
| `book_id` | string | Yes | The book |
| `chapter_id` | string | Yes | The chapter |
| `title` | string | No | 1–300 characters |
| `kind` | string | No | `chapter`, `front_matter`, `back_matter`, `opening_credits`, `closing_credits` or `retail_sample` |
| `included` | boolean | No | `false` leaves it out of render and export |

**Result:** `chapter_id`, `title`, `kind` and `included`.

**Errors:** none of the three fields given; `Chapter not found`.

### `mirli.move_chapter`

Moves a chapter to a position in the book.

| Argument | Type | Required | Description |
|---|---|---|---|
| `book_id` | string | Yes | The book |
| `chapter_id` | string | Yes | The chapter |
| `position` | integer | Yes | 0 is first. A position past the end moves it last |

**Result:** `chapter_id`, its `position`, and `order`, every chapter id in the new order.

**Errors:** `No chapter <CHAPTER_ID> in this book.`

### `mirli.delete_chapter`

Deletes a chapter, its paragraphs and their voiced audio for good. It does not go to the trash, and a book keeps at
least one chapter.

| Argument | Type | Required | Description |
|---|---|---|---|
| `book_id` | string | Yes | The book |
| `chapter_id` | string | Yes | The chapter |

**Result:** `deleted` (the chapter's id), `title` and a `note`.

**Errors:** `No chapter <CHAPTER_ID> in this book.`; `A book keeps at least one chapter.`

## Voicing and export

### `mirli.render_audiobook`

Voices every unvoiced paragraph of a book, one chapter, or chosen paragraphs, each on its reader's voice. Locked
paragraphs are never redone. Blocks until the run finishes unless `wait` is `false`, with a progress notification as
each paragraph is voiced. This is the slow one: expect minutes per chapter.

| Argument | Type | Required | Description |
|---|---|---|---|
| `book_id` | string | Yes | The book |
| `chapter_id` | string | No | Voice only this chapter |
| `paragraph_ids` | string[] | No | Voice only these paragraphs. Wins over `chapter_id` |
| `overwrite` | boolean | No | Voice paragraphs that already have audio again. Default `false` |
| `wait` | boolean | No | Default `true`. `false` returns the run at once |
| `timeout_s` | integer | No | 10–86,400. Default `3600`. After this the tool stops waiting; the run carries on in the app |

**Result:** `run` (`id`, `status`, `total`, `done`, `failed`, `error`), `waited`, and once it waited, `finished` and
the book. When the timeout is reached first, a `note` says the run is still going.

**Errors:** `Book not found`.

### `mirli.add_bed`

Adds a music or ambience bed, or a sound effect at a paragraph, to a chapter, from a library sound or a prompt. The bed
lands on its own track in the chapter's story. Beds loop to the chapter's length, fade, and duck under the narration
when exported.

| Argument | Type | Required | Description |
|---|---|---|---|
| `book_id`, `chapter_id` | string | Yes | The book and chapter |
| `kind` | `music`, `ambience`, `sfx` | No | Default `music` |
| `sound_id` | string | One of two | A library sound |
| `prompt` | string | One of two | Generate the bed from this description, up to 2,000 characters |
| `model` | string | No | The model for `prompt`. Default an installed music model, or a sound-effect model for ambience and SFX |
| `duration_s` | number | No | Length to generate, up to 300 seconds. Looping covers the rest |
| `gain_db` | number | No | −40 to 24. Default −18 for music, −24 for ambience, −6 for SFX |
| `mode` | `full`, `intro`, `outro`, `intro_outro` | No | Where a music or ambience bed plays. Default the whole chapter |
| `intro_s` | number | No | 0.5–600. Length of the intro and outro pieces |
| `loop` | boolean | No | Repeat to fill. Default on for music and ambience |
| `fade_in_s`, `fade_out_s` | number | No | 0–60 |
| `paragraph_id` | string | No | SFX: the paragraph it plays at, from `get_audiobook` |
| `offset_s` | number | No | SFX: seconds after that paragraph starts, −600 to 600 |
| `duck_db` | number | No | 0–40. How far the bed dips under the narration. `0` turns ducking off |

A `prompt` **blocks** while the bed is generated, for up to 15 minutes. A bed that plays under only part of a chapter
(`scene` mode) is set through [the HTTP API](./API-AUDIOBOOKS.md#add-a-bed).

**Result:** `bed` (see [Bed object](./API-AUDIOBOOKS.md#bed-object)), `clips` (how many were placed), a `note`, and
`open_in_studio`, a link to the chapter's timeline.

**Errors:** neither `sound_id` nor `prompt`; no suitable model installed; the generation failed.

### `mirli.master_and_export_audiobook`

Masters each chapter (ACX loudness and peak by default), checks it against the ACX numbers, and writes the files.
**Blocks** until the export is written.

| Argument | Type | Required | Description |
|---|---|---|---|
| `book_id` | string | Yes | The book |
| `format` | `mp3`, `wav`, `flac`, `m4b` | No | Default `mp3` |
| `layout` | `files`, `single` | No | `files`: one file per chapter, zipped, with ACX names. `single`: one file. Default `files`; M4B is always `single` |
| `mastering` | `acx`, `podcast`, `none` | No | Default `acx` |
| `bitrate_kbps` | integer | No | MP3 only, 32–320. Default `192`, which ACX wants |
| `chapter_ids` | string[] | No | Default every included chapter |
| `include_cover` | boolean | No | Default `true` |
| `include_transcripts` | boolean | No | Also write SRT and VTT captions and read-along JSON. Default `false` |
| `include_beds` | boolean | No | Mix the beds in. Default on, and off when a retail sample is exported, since ACX samples must not contain music |
| `timeout_s` | integer | No | 10–86,400. Default `3600` |

**Result:** `export_id`, `status`, `path` (the absolute path of the zip or file), `download_url`, `request`,
`qc_failures` (each failed ACX check with its `chapter_id`, `check` and `message`), `qc_passed` and `bed_warnings`.
When the timeout is reached first, a `note` says the export carries on in the app.

**Errors:** the export failed (the error says why, such as no ffmpeg for MP3, FLAC or M4B); `Book not found`.

## What's next

- [Audiobook endpoints](./API-AUDIOBOOKS.md) for the same work over HTTP.
- [Make an audiobook](./AUDIOBOOKS.md) in the app.
- [Sound tools](./MCP-SOUNDS.md#soundboxlist_trash) to list and restore the trash.
