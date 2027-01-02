# Audiobooks endpoints

An audiobook is a list of chapters. Each chapter is backed by one
[story](./API-STORIES.md), named by its `story_id`, and each paragraph is one
of that story's [segments](./API-SEGMENTS.md) on track 0. Music, ambience and
sound-effect beds sit on tracks 1 and up. The story, segment and track routes
therefore work on a chapter too, but the routes on this page keep a book's
cast, status and locks right, so use them for book work.

Every route is under `/api/audiobooks`, except the global pronunciation rules
at `/api/pronunciations`. [Make an audiobook](./AUDIOBOOKS.md) describes the
features, and agents reach the same work through the
[audiobook MCP tools](./MCP-AUDIOBOOKS.md). Deleting a book moves it to the
[trash](./API-TRASH.md).

Each endpoint lists the errors it returns itself. A `422` is a body that fails
validation. Any endpoint can also return the
[common errors](./API-ERRORS.md#common-errors).

## Book object

The book endpoints return this object. `server/src/audiobook/types.ts` holds
the full type.

| Field | Type | Description |
|---|---|---|
| `id` | string | The book's id |
| `project_id` | string or null | The project it is filed in |
| `title` | string | 1 to 300 characters. Default `Untitled book` |
| `subtitle`, `author`, `narrator`, `series`, `publisher` | string or null | Up to 300 characters. `narrator` is the credited name for the credits and metadata |
| `description` | string or null | Up to 20,000 characters |
| `language` | string | A BCP 47 tag. Default `en` |
| `genres` | string[] | Up to 30 |
| `series_index` | number or null | Place in the series |
| `isbn`, `publication_date` | string or null | Up to 40 characters |
| `cover_path` | string or null | The cover's path inside the library |
| `settings` | object | See the settings table |
| `created_at`, `updated_at` | string | ISO 8601 times |
| `chapters` | object[] | Get, create and update only: each a [chapter object](#chapter-object) |
| `characters` | object[] | Get, create and update only: the cast |
| `stats` | object | Totals for the book: `chapters`, `paragraphs`, `voiced`, `stale`, `locked`, `characters` (text characters), `duration_s` and `open_notes` |

`settings` holds:

| Field | Type | Description |
|---|---|---|
| `model_id` | string or null | Default text-to-speech model for the book |
| `narrator_voice_id` | string or null | The voice for every paragraph with no character |
| `request_options` | object | Default delivery for every chapter |
| `pacing` | object | `paragraph_gap_s`, `heading_gap_s`, `scene_break_s` (0 to 30), `head_room_tone_s` and `tail_room_tone_s` (0 to 10) |
| `mastering` | string | `acx`, `podcast` or `none` |
| `cast_mode` | string | `single`: the narrator reads everything. `multi`: characters get their own voices |
| `dialogue_only` | boolean | A paragraph cast to a character: the character reads only the quoted words and the narrator the rest. Default `true` |
| `narrate_tags` | boolean | With `dialogue_only`, the narrator also reads tags such as "she said" between quotes. Default `false` |

## Chapter object

| Field | Type | Description |
|---|---|---|
| `id` | string | The chapter's id |
| `book_id`, `story_id` | string | Its book, and the story that holds its paragraphs and timeline |
| `position` | integer | Its place in the book, from 0 |
| `title` | string | Up to 300 characters |
| `kind` | string | `chapter`, `front_matter`, `back_matter`, `opening_credits`, `closing_credits` or `retail_sample` |
| `included` | boolean | `false` keeps it in the book but leaves it out of render and export |
| `stats` | object | `paragraphs`, `voiced`, `locked`, `characters` and `duration_s` |
| `status` | string | `empty`, `partial`, `voiced` or `mastered` |
| `open_notes` | integer | Unresolved review notes in the chapter |

## Paragraph object

A paragraph is a [segment object](./API-SEGMENTS.md) with these fields added:

| Field | Type | Description |
|---|---|---|
| `chapter_id` | string | Its chapter |
| `character_id` | string or null | Who reads it. `null` is the narrator |
| `locked` | boolean | Rendering, find and replace, and re-voicing leave it alone |
| `is_heading` | boolean | A chapter heading. The heading gap follows it |
| `model_id` | string or null | Its own model, or `null` for the character's or the book's |
| `status` | string | `unvoiced`, `voiced`, `stale` (voiced, but its text, voice or pronunciation changed since) or `locked` |

## List books

`GET /api/audiobooks`

Returns every book with its `stats`, without chapters or characters.

| Name | Type | Required | Description |
|---|---|---|---|
| `?project_id` | string | No | One project's books, or `none` for books in no project. Default every book |

This request lists every book:

```bash
curl "http://127.0.0.1:17494/api/audiobooks"
```

A successful response is `200 OK` with an array of
[book objects](#book-object). A book in the trash is left out.

This endpoint returns only the common errors.

## Create a book

`POST /api/audiobooks`

Creates a blank book with one empty chapter. Every field of the
[book object](#book-object) from `project_id` to `settings` can be set; all
are optional. To start from a manuscript, see
[Import a manuscript](#import-a-manuscript).

This request creates a book read on one voice:

```bash
curl -X POST "http://127.0.0.1:17494/api/audiobooks" \
  -H 'Content-Type: application/json' \
  -d '{
    "title": "The Lighthouse",
    "author": "A. Writer",
    "settings": {
      "narrator_voice_id": "<VOICE_ID>",
      "cast_mode": "single"
    }
  }'
```

A successful response is `201 Created` with the new
[book object](#book-object), chapters and characters included.

| Status | Cause |
|---|---|
| `422` | A field is out of range, such as a `title` over 300 characters |

## Get a book

`GET /api/audiobooks/<BOOK_ID>`

Returns one book with its chapters, characters and stats.

| Name | Type | Required | Description |
|---|---|---|---|
| `<BOOK_ID>` | string | Yes | The book's id |

This request reads one book:

```bash
curl "http://127.0.0.1:17494/api/audiobooks/<BOOK_ID>"
```

A successful response is `200 OK` with the [book object](#book-object). The
example is abridged:

```jsonc
{
  "id": "5b1e0c2a-7d34-4f8e-a6b9-2c3d4e5f6a7b",
  "title": "The Lighthouse",
  "language": "en",
  "chapters": [
    {
      "id": "c81f2e40-1a2b-4c3d-8e9f-0a1b2c3d4e5f",
      "story_id": "8d2f4a10-6c3b-4e7a-9f21-0b5c7d9e1a32",
      "position": 0,
      "title": "Chapter One",
      "kind": "chapter",
      "included": true,
      "status": "partial",
      "stats": { "paragraphs": 42, "voiced": 17, "locked": 0, "characters": 18350, "duration_s": 402.6 }
      // ...more fields
    }
  ],
  "characters": [],
  "stats": { "chapters": 1, "paragraphs": 42, "voiced": 17, "stale": 2 }
  // ...more fields
}
```

| Status | Cause |
|---|---|
| `404` | No book has this id (`Book not found`) |

The other per-book routes return the same `404`.

## Update a book

`PATCH /api/audiobooks/<BOOK_ID>`

Changes metadata or settings. `settings` merges with what the book has, so a
body can change one setting. Changing the narrator voice updates the
paragraphs' voices and marks their audio stale; nothing is re-voiced.

| Name | Type | Required | Description |
|---|---|---|---|
| `<BOOK_ID>` | string | Yes | The book's id |
| Any field from `project_id` to `settings` | mixed | No | As in the [book object](#book-object) |

This request changes the pacing between paragraphs:

```bash
curl -X PATCH "http://127.0.0.1:17494/api/audiobooks/<BOOK_ID>" \
  -H 'Content-Type: application/json' \
  -d '{"settings": {"pacing": {"paragraph_gap_s": 0.8}}}'
```

A successful response is `200 OK` with the updated
[book object](#book-object).

| Status | Cause |
|---|---|
| `404` | No book has this id |
| `422` | A field is out of range |

## Delete a book

`DELETE /api/audiobooks/<BOOK_ID>`

Moves a book to the [trash](./API-TRASH.md) with its chapters and voiced
audio. It leaves every list and its render runs stop. After 30 days it is
deleted for good.

| Name | Type | Required | Description |
|---|---|---|---|
| `<BOOK_ID>` | string | Yes | The book's id |
| `?permanent` | boolean | No | `true` deletes the book now, skipping the trash |
| `?delete_sounds` | boolean | No | With `permanent=true`, `false` keeps the book's audio in the library. Default `true` |

This request moves a book to the trash:

```bash
curl -X DELETE -H 'X-Soundbox: 1' \
  "http://127.0.0.1:17494/api/audiobooks/<BOOK_ID>"
```

A successful response is `204 No Content`.

| Status | Cause |
|---|---|
| `404` | No book has this id, or it is already in the trash |

## Add a chapter

`POST /api/audiobooks/<BOOK_ID>/chapters`

Adds a chapter, empty or with paragraphs.

| Name | Type | Required | Description |
|---|---|---|---|
| `<BOOK_ID>` | string | Yes | The book's id |
| `title` | string | No | Up to 300 characters. Default `New chapter` |
| `kind` | string | No | As in the [chapter object](#chapter-object). Default `chapter` |
| `included` | boolean | No | Default `true` |
| `position` | integer or null | No | 0 is first. Default the end |
| `paragraphs` | string[] | No | Up to 5,000, one string per paragraph |

To paste a block of text and have it split into paragraphs the way an import
is, use `POST /api/audiobooks/<BOOK_ID>/chapters/from-text` with `text` (up to
2,000,000 characters) and optionally `title`, `kind`, `position`, `markdown`
and `max_chars` (80 to 20,000, the longest paragraph).

This request adds a chapter with two paragraphs:

```bash
curl -X POST "http://127.0.0.1:17494/api/audiobooks/<BOOK_ID>/chapters" \
  -H 'Content-Type: application/json' \
  -d '{"title": "Chapter Two", "paragraphs": ["The fog came in at dusk.", "Nobody saw the boat."]}'
```

A successful response is `201 Created` with the new
[chapter object](#chapter-object).

| Status | Cause |
|---|---|
| `404` | No book has this id |
| `422` | A field is out of range |

## Update a chapter

`PATCH /api/audiobooks/<BOOK_ID>/chapters/<CHAPTER_ID>`

Renames a chapter, changes its kind, or includes or excludes it.

| Name | Type | Required | Description |
|---|---|---|---|
| `<BOOK_ID>`, `<CHAPTER_ID>` | string | Yes | The book's and chapter's ids |
| `title` | string | No | 1 to 300 characters |
| `kind` | string | No | As in the [chapter object](#chapter-object) |
| `included` | boolean | No | `false` leaves it out of render and export |

This request leaves a chapter out of the export:

```bash
curl -X PATCH "http://127.0.0.1:17494/api/audiobooks/<BOOK_ID>/chapters/<CHAPTER_ID>" \
  -H 'Content-Type: application/json' \
  -d '{"included": false}'
```

A successful response is `200 OK` with the updated
[chapter object](#chapter-object).

| Status | Cause |
|---|---|
| `404` | No chapter with this id in this book (`Chapter not found`) |

## Delete a chapter

`DELETE /api/audiobooks/<BOOK_ID>/chapters/<CHAPTER_ID>`

Deletes a chapter, its paragraphs and their takes for good. It does not go to
the trash.

> [!WARNING]
> A deleted chapter cannot be restored. Its voiced audio is deleted too unless
> `?delete_sounds=false` is sent.

| Name | Type | Required | Description |
|---|---|---|---|
| `<BOOK_ID>`, `<CHAPTER_ID>` | string | Yes | The book's and chapter's ids |
| `?delete_sounds` | boolean | No | `false` keeps the audio in the library. Default `true` |

This request deletes a chapter and keeps its audio:

```bash
curl -X DELETE -H 'X-Soundbox: 1' \
  "http://127.0.0.1:17494/api/audiobooks/<BOOK_ID>/chapters/<CHAPTER_ID>?delete_sounds=false"
```

A successful response is `204 No Content`.

| Status | Cause |
|---|---|
| `404` | No chapter with this id in this book |

## Reorder chapters

`POST /api/audiobooks/<BOOK_ID>/chapters/reorder`

Puts the chapters in a new order.

| Name | Type | Required | Description |
|---|---|---|---|
| `<BOOK_ID>` | string | Yes | The book's id |
| `ids` | string[] | Yes | Every chapter id of the book, once each, in the new order |

This request swaps two chapters:

```bash
curl -X POST "http://127.0.0.1:17494/api/audiobooks/<BOOK_ID>/chapters/reorder" \
  -H 'Content-Type: application/json' \
  -d '{"ids": ["<CHAPTER_ID_2>", "<CHAPTER_ID_1>"]}'
```

A successful response is `200 OK` with the chapters in their new order.

| Status | Cause |
|---|---|
| `422` | `ids` does not list every chapter of the book exactly once |

## List paragraphs

`GET /api/audiobooks/<BOOK_ID>/chapters/<CHAPTER_ID>/paragraphs`

Returns a chapter's paragraphs in reading order.

| Name | Type | Required | Description |
|---|---|---|---|
| `<BOOK_ID>`, `<CHAPTER_ID>` | string | Yes | The book's and chapter's ids |

This request lists one chapter's paragraphs:

```bash
curl "http://127.0.0.1:17494/api/audiobooks/<BOOK_ID>/chapters/<CHAPTER_ID>/paragraphs"
```

A successful response is `200 OK` with an array of
[paragraph objects](#paragraph-object).

| Status | Cause |
|---|---|
| `404` | No chapter with this id in this book |

## Update a paragraph

`PATCH /api/audiobooks/<BOOK_ID>/paragraphs/<PARAGRAPH_ID>`

Changes a paragraph's text, reader, lock, heading flag or model. New text
marks voiced audio `stale`. The body carries at least one field.

| Name | Type | Required | Description |
|---|---|---|---|
| `<BOOK_ID>`, `<PARAGRAPH_ID>` | string | Yes | The book's id and the paragraph's segment id |
| `text` | string | No | The whole new text, up to 20,000 characters |
| `character_id` | string or null | No | Who reads it. `null` is the narrator |
| `locked` | boolean | No | |
| `is_heading` | boolean | No | |
| `model_id` | string or null | No | This paragraph's own model. `null` goes back to the character's or the book's |

This request gives a paragraph to a character:

```bash
curl -X PATCH "http://127.0.0.1:17494/api/audiobooks/<BOOK_ID>/paragraphs/<PARAGRAPH_ID>" \
  -H 'Content-Type: application/json' \
  -d '{"character_id": "<CHARACTER_ID>"}'
```

A successful response is `200 OK` with the updated
[paragraph object](#paragraph-object).

| Status | Cause |
|---|---|
| `404` | No paragraph with this id in this book (`Paragraph not found`) |
| `422` | The body has no field to change (`Nothing to update`) |

To give many paragraphs to one reader at once, use
`POST /api/audiobooks/<BOOK_ID>/paragraphs/cast` with `segment_ids` (1 to
5,000) and `character_id` (`null` for the narrator). It returns
`{ "changed": n }`.

## Find and replace

`POST /api/audiobooks/<BOOK_ID>/replace`

Replaces text across a book's paragraphs. Locked paragraphs are skipped and
counted.

| Name | Type | Required | Description |
|---|---|---|---|
| `<BOOK_ID>` | string | Yes | The book's id |
| `find` | string | Yes | 1 to 1,000 characters |
| `replace` | string | No | Up to 1,000 characters. Default empty, which removes the match |
| `case_sensitive`, `whole_word` | boolean | No | Default `false` |
| `regex` | boolean | No | Treat `find` as a regular expression; `replace` may use `$1` |
| `chapter_ids` | string[] | No | Only these chapters. Default every chapter |
| `dry_run` | boolean | No | Count without changing anything |

This request counts the matches without changing them:

```bash
curl -X POST "http://127.0.0.1:17494/api/audiobooks/<BOOK_ID>/replace" \
  -H 'Content-Type: application/json' \
  -d '{"find": "Mr.", "replace": "Mister", "dry_run": true}'
```

A successful response is `200 OK`:

```json
{
  "matches": 14,
  "paragraphs": 11,
  "skipped_locked": 1,
  "skipped_matches": 2,
  "changed": [
    { "chapter_id": "<CHAPTER_ID>", "segment_id": "<PARAGRAPH_ID>" }
  ],
  "dry_run": true
}
```

| Status | Cause |
|---|---|
| `404` | No book has this id |
| `422` | `find` is empty |

## Import a manuscript

Importing takes two calls. The first reads a file, pasted text or a web page
into a preview that the server keeps for an hour. The second turns the
preview into a book, with any changes to its sections and metadata.

### Preview a file

`POST /api/audiobooks/import/parse`

Reads a manuscript file sent as the raw request body. EPUB, PDF, DOCX, ODT,
RTF, FB2, plain text, Markdown and HTML are read. The format is detected from
the bytes, the file name and the `Content-Type`.

| Name | Type | Required | Description |
|---|---|---|---|
| `?filename` | string | No | The file's name, which helps detection |
| `?max_chars` | integer | No | The longest paragraph, 100 to 20,000. Longer ones are split |
| Body | bytes | Yes | The file, up to 256 MB |

This request previews an EPUB:

```bash
curl -X POST "http://127.0.0.1:17494/api/audiobooks/import/parse?filename=lighthouse.epub" \
  -H 'Content-Type: application/epub+zip' \
  --data-binary @lighthouse.epub
```

A successful response is `201 Created` with the preview. The example is
abridged:

```jsonc
{
  "id": "<PREVIEW_ID>",
  "expires_at": "2026-11-30T14:00:00.000Z",
  "metadata": { "title": "The Lighthouse", "author": "A. Writer", "language": "en" },
  "cover": { "token": "<TOKEN>", "mime": "image/jpeg", "bytes": 182044 },
  "sections": [
    { "title": "Copyright", "kind": "front_matter", "included": false, "paragraphs": ["..."], "characters": 412 },
    { "title": "Chapter One", "kind": "chapter", "included": true, "paragraphs": ["..."], "characters": 18350 }
  ],
  "warnings": [],
  "stats": { "sections": 2, "paragraphs": 46, "characters": 18762 }
  // ...more fields
}
```

| Status | Cause |
|---|---|
| `400` | The body is empty |
| `413` | The file is over 256 MB |
| `415` | The format is not one Mirli reads, or the file is DRM-protected |
| `422` | No readable text was found |

`POST /api/audiobooks/import/text` does the same for pasted text: `text` (up
to 20,000,000 characters), `title` and `max_chars`. Its chapters are split on
headings.

### Preview a web page

`POST /api/audiobooks/import/url`

Fetches a web page or document and reads it into a preview. The server only
connects to public addresses: loopback, private, link-local and cloud
metadata ranges are refused after DNS and on every redirect. To allow a host
on your own network, set `MIRLI_IMPORT_PRIVATE_HOSTS` (see
[Environment variables](./INSTALL-ENV.md)).

| Name | Type | Required | Description |
|---|---|---|---|
| `url` | string | Yes | An `http` or `https` address, up to 4,000 characters |
| `max_chars` | integer | No | As for a file |

This request previews a web page:

```bash
curl -X POST "http://127.0.0.1:17494/api/audiobooks/import/url" \
  -H 'Content-Type: application/json' \
  -d '{"url": "https://example.com/stories/lighthouse.html"}'
```

A successful response is `201 Created` with the preview, as for a file.

| Status | Cause |
|---|---|
| `403` | The address is private or local and not allowed |
| `413` | The page is too large |
| `415` | The address is not a document or web page |
| `422` | Not a valid `http` or `https` address, or it carries a user name or password |
| `502` | The page could not be loaded, answered with an error, or redirected too often |
| `504` | The page took too long to load |

### Create a book from a preview

`POST /api/audiobooks/import/commit`

Turns a preview into a book and discards the preview.

| Name | Type | Required | Description |
|---|---|---|---|
| `preview_id` | string | Yes | The preview's `id` |
| `edits` | object | No | `metadata` (any of the preview's metadata fields) and `sections`: the book's chapters in order, each `{ title, kind, included, parts }`, where each part is `{ section, start?, end? }`, an index into the preview's sections and a paragraph range. Two parts merge sections; a range splits one. Omitted, the sections are used as detected |
| `settings` | object | No | Book settings, as in the [book object](#book-object) |
| `project_id` | string or null | No | The project to file it in |
| `headings` | boolean | No | Read each chapter's title as its first paragraph. Default `true` |

This request creates the book with a corrected title:

```bash
curl -X POST "http://127.0.0.1:17494/api/audiobooks/import/commit" \
  -H 'Content-Type: application/json' \
  -d '{"preview_id": "<PREVIEW_ID>", "edits": {"metadata": {"title": "The Lighthouse Keeper"}}}'
```

A successful response is `201 Created` with the new
[book object](#book-object).

| Status | Cause |
|---|---|
| `404` | The preview has expired (`That import has expired. Add the file again.`) |
| `422` | An edit names a section or range the preview does not have |

## Add a character

`POST /api/audiobooks/<BOOK_ID>/characters`

Adds a character to the cast.

| Name | Type | Required | Description |
|---|---|---|---|
| `<BOOK_ID>` | string | Yes | The book's id |
| `name` | string | Yes | 1 to 200 characters |
| `aliases` | string[] | No | Other names the text uses, up to 50 |
| `description` | string or null | No | Age, accent, temperament. Drives voice suggestions |
| `voice_id` | string or null | No | A [saved voice](./API-VOICES.md) |
| `model_id` | string or null | No | `null` reads on the book's model |
| `request_options` | object | No | The character's delivery |
| `color` | integer | No | 0 to 63, a colour index |

This request adds a character with a voice:

```bash
curl -X POST "http://127.0.0.1:17494/api/audiobooks/<BOOK_ID>/characters" \
  -H 'Content-Type: application/json' \
  -d '{"name": "Elizabeth", "aliases": ["Lizzy"], "voice_id": "<VOICE_ID>"}'
```

A successful response is `201 Created` with the character.

| Status | Cause |
|---|---|
| `404` | No book has this id |
| `422` | `name` is missing |

`PATCH` and `DELETE` on `/api/audiobooks/<BOOK_ID>/characters/<CHARACTER_ID>`
change or remove one; `GET /api/audiobooks/<BOOK_ID>/characters` lists them.
Changing a character's voice marks its voiced paragraphs stale.

## Detect characters

`POST /api/audiobooks/<BOOK_ID>/characters/detect`

Finds speakers in the text, assigns dialogue paragraphs to them, and by
default gives each a suggested voice.

| Name | Type | Required | Description |
|---|---|---|---|
| `<BOOK_ID>` | string | Yes | The book's id |
| `chapter_ids` | string[] | No | Only these chapters |
| `split_dialogue` | boolean | No | Split paragraphs that mix narration and speech. Default `false` |
| `heuristic_only` | boolean | No | Skip the prompt assistant and use the rule-based detector. Default `false` |
| `suggest_voices` | boolean | No | Give each character a suggested voice. Default `true` |

This request detects characters across the book:

```bash
curl -X POST -H 'X-Soundbox: 1' \
  "http://127.0.0.1:17494/api/audiobooks/<BOOK_ID>/characters/detect"
```

A successful response is `200 OK` with the detection result, the book's
`characters` and `voices_applied`, the number of voices set.

| Status | Cause |
|---|---|
| `404` | No book has this id |

`POST /api/audiobooks/<BOOK_ID>/characters/<CHARACTER_ID>/suggest-voice`
suggests a voice for one character, and `.../characters/suggest-voices` with
`apply` for all of them.

## Add a pronunciation rule

`POST /api/audiobooks/<BOOK_ID>/pronunciations`

Adds a rule for how a word is read. Rules apply top to bottom and the first
match wins. Paragraphs the rule changes become `stale`. The same routes under
`/api/pronunciations` hold the shared rules, which all speech except calls uses. A book's own
rules come before them.

| Name | Type | Required | Description |
|---|---|---|---|
| `<BOOK_ID>` | string | Yes | The book's id |
| `term` | string | Yes | The word or phrase as written, up to 200 characters |
| `replacement` | string | Yes | The respelling, or the phoneme string for `ipa` and `cmu`. Up to 500 characters |
| `kind` | string | No | `alias` (the default), `ipa` or `cmu` |
| `case_sensitive`, `whole_word` | boolean | No | |
| `position` | integer | No | Its place in the list, from 0 |

This request respells a name:

```bash
curl -X POST "http://127.0.0.1:17494/api/audiobooks/<BOOK_ID>/pronunciations" \
  -H 'Content-Type: application/json' \
  -d '{"term": "Siobhan", "replacement": "shi-VAWN", "whole_word": true}'
```

A successful response is `201 Created` with the rule.

| Status | Cause |
|---|---|
| `404` | No book has this id |
| `422` | `term` or `replacement` is missing |

`PATCH` and `DELETE` on `.../pronunciations/<RULE_ID>` change or remove a
rule, `POST .../pronunciations/reorder` with `ids` reorders them,
`POST .../pronunciations/suggest` proposes terms from the text, and
`POST .../pronunciations/import` takes a `.pls` or `.txt` file as the body.
`GET .../pronunciations/export.pls` and `export.txt` download them.
`POST .../pronunciations/play` with `rule_id`, or a `draft` rule, reads the term
and returns the job: in its sentence for a book, on its own for a shared rule.

## Voice one paragraph

`POST /api/audiobooks/<BOOK_ID>/paragraphs/<PARAGRAPH_ID>/generate`

Voices one paragraph on its reader's voice. With `range`, only the selected
words are voiced again and spliced into the existing take.

| Name | Type | Required | Description |
|---|---|---|---|
| `<BOOK_ID>`, `<PARAGRAPH_ID>` | string | Yes | The book's id and the paragraph's segment id |
| `range` | object | No | `{ start, end }`, character offsets into the paragraph's text |

This request voices a paragraph:

```bash
curl -X POST -H 'X-Soundbox: 1' \
  "http://127.0.0.1:17494/api/audiobooks/<BOOK_ID>/paragraphs/<PARAGRAPH_ID>/generate"
```

A whole paragraph returns `202 Accepted` with `{ "job_id": "<JOB_ID>" }`; the
[jobs endpoints](./API-JOBS.md) follow it. A `range` waits and returns
`200 OK` with the splice it made.

| Status | Cause |
|---|---|
| `404` | No paragraph with this id in this book |

Each voicing is kept as a take. `GET .../paragraphs/<PARAGRAPH_ID>/takes`
lists them, `POST .../takes/<TAKE_ID>/select` puts an earlier take back on
the timeline, and `DELETE .../takes/<TAKE_ID>` deletes one.

## Start a render

`POST /api/audiobooks/<BOOK_ID>/render`

Starts a run that voices a book, a chapter or chosen paragraphs, each on its
reader's voice. Locked paragraphs are never redone. A run is saved, so it
resumes after a restart.

| Name | Type | Required | Description |
|---|---|---|---|
| `<BOOK_ID>` | string | Yes | The book's id |
| `scope` | object | No | `{ "kind": "book" }` (the default), `{ "kind": "chapter", "chapter_id" }` or `{ "kind": "paragraphs", "segment_ids" }` (1 to 5,000) |
| `overwrite` | boolean | No | Voice paragraphs that already have audio again. Default `false` |
| `max_retries` | integer | No | 0 to 2. Retries for a paragraph that fails |
| `asr_check` | boolean | No | Check the words with an installed speech-recognition model. Slower, because the two models swap per paragraph. Default `false` |

This request voices one chapter:

```bash
curl -X POST "http://127.0.0.1:17494/api/audiobooks/<BOOK_ID>/render" \
  -H 'Content-Type: application/json' \
  -d '{"scope": {"kind": "chapter", "chapter_id": "<CHAPTER_ID>"}}'
```

A successful response is `201 Created` with the run:

```json
{
  "id": "<RUN_ID>",
  "book_id": "<BOOK_ID>",
  "scope": { "kind": "chapter", "chapter_id": "<CHAPTER_ID>" },
  "overwrite": false,
  "status": "queued",
  "total": 42,
  "done": 0,
  "failed": 0,
  "current_segment_id": null,
  "error": null,
  "created_at": "2026-11-30T13:00:00.000Z",
  "updated_at": "2026-11-30T13:00:00.000Z"
}
```

`status` is `queued`, `running`, `paused`, `done`, `failed` or `cancelled`.

| Status | Cause |
|---|---|
| `404` | No book has this id |
| `409` | `asr_check` is on and no speech-recognition model is installed |

`GET .../renders` lists the book's runs with their progress, and
`GET .../renders/<RUN_ID>` reads one. `POST .../renders/<RUN_ID>/pause`,
`/resume` and `/cancel` control a run and return it.

## Estimate a render

`GET /api/audiobooks/<BOOK_ID>/estimate`

Predicts how long the finished audio will be and how long voicing what is left
will take, per chapter and in total.

| Name | Type | Required | Description |
|---|---|---|---|
| `<BOOK_ID>` | string | Yes | The book's id |
| `?chapter_id` | string | No | One chapter only |
| `?overwrite` | boolean | No | `true` counts voiced paragraphs too |

This request estimates the whole book:

```bash
curl "http://127.0.0.1:17494/api/audiobooks/<BOOK_ID>/estimate"
```

A successful response is `200 OK` with `chapters` (each with `paragraphs`,
`to_voice`, `characters`, `audio_s` and `render_s`), the same counts in
`total`, `basis` (the rate assumed for each model, and whether it was measured
on this machine) and `asr_model`.

| Status | Cause |
|---|---|
| `404` | No book has this id |

## Analyse loudness

`POST /api/audiobooks/<BOOK_ID>/master/analyze`

Measures each chapter and checks it against the ACX numbers, without writing
any files.

| Name | Type | Required | Description |
|---|---|---|---|
| `<BOOK_ID>` | string | Yes | The book's id |
| `mastering` | string | No | `acx`, `podcast` or `none`. Default the book's setting |
| `chapter_ids` | string[] | No | Default every included chapter |
| `include_beds` | boolean | No | Measure with the beds mixed in |

This request checks the whole book:

```bash
curl -X POST -H 'X-Soundbox: 1' \
  "http://127.0.0.1:17494/api/audiobooks/<BOOK_ID>/master/analyze"
```

A successful response is `200 OK` with one entry per chapter: `chapter_id`,
a `report` (`rms_db`, `peak_dbfs`, `noise_floor_db`, `integrated_lufs`,
`duration_s`, head and tail silence, sample rate and channels) and `checks`,
each `{ id, pass, message }`.

| Status | Cause |
|---|---|
| `404` | No book has this id |

`POST /api/audiobooks/<BOOK_ID>/credits` writes opening and closing credits
chapters and a retail sample. Its body takes `opening`, `closing`, `replace`
(rewrite existing credits) and `sample` (`false`, or
`{ chapter_id?, target_s?, format? }` with `target_s` 60 to 290).

## Start an export

`POST /api/audiobooks/<BOOK_ID>/exports`

Masters the chosen chapters and writes them as files. Export runs in the
background.

| Name | Type | Required | Description |
|---|---|---|---|
| `<BOOK_ID>` | string | Yes | The book's id |
| `format` | string | Yes | `mp3`, `wav`, `flac` or `m4b` |
| `layout` | string | Yes | `files`: one file per chapter, zipped, with ACX names. `single`: one file. M4B is always one file, with chapter markers |
| `mastering` | string | Yes | `acx`, `podcast` or `none` |
| `bitrate_kbps` | integer | No | MP3 only, 32 to 320. ACX wants 192 |
| `chapter_ids` | string[] | No | Default every included chapter |
| `include_cover` | boolean | No | Default `true` |
| `include_transcripts` | boolean | No | Also write SRT and VTT captions and read-along JSON. Default `false` |
| `include_beds` | boolean | No | Mix the beds in. Default on, and always off for a retail sample, since ACX samples must not contain music |

This request exports ACX-ready MP3 files:

```bash
curl -X POST "http://127.0.0.1:17494/api/audiobooks/<BOOK_ID>/exports" \
  -H 'Content-Type: application/json' \
  -d '{"format": "mp3", "layout": "files", "mastering": "acx", "bitrate_kbps": 192}'
```

A successful response is `202 Accepted` with the export record: `id`,
`request`, `status` (`queued`, `running`, `done` or `failed`), `path` (the
absolute path of the zip or file once done), `qc` (each chapter's checks, as
in [Analyse loudness](#analyse-loudness)) and `error`.

| Status | Cause |
|---|---|
| `400` | The format needs ffmpeg and it is not available, a chapter id in `chapter_ids` is not in this book, or no chapter is included |
| `404` | No book has this id |
| `422` | `format`, `layout` or `mastering` is missing or unknown |

`GET .../exports` lists a book's exports, `GET .../exports/<EXPORT_ID>` reads
one, and `DELETE .../exports/<EXPORT_ID>` removes it.

## Download an export

`GET /api/audiobooks/<BOOK_ID>/exports/<EXPORT_ID>/download`

Returns the finished zip or file as an attachment.

| Name | Type | Required | Description |
|---|---|---|---|
| `<BOOK_ID>`, `<EXPORT_ID>` | string | Yes | The book's and export's ids |

This request saves an export:

```bash
curl -OJ "http://127.0.0.1:17494/api/audiobooks/<BOOK_ID>/exports/<EXPORT_ID>/download"
```

A successful response is `200 OK` with the file.

| Status | Cause |
|---|---|
| `404` | No export with this id for this book |
| `409` | The export is not finished, or its file is gone |

`GET /api/audiobooks/<BOOK_ID>/chapters/<CHAPTER_ID>/timings` returns where
each paragraph starts and ends in the chapter's exported file.

## Beds

A bed is music, ambience or a sound effect laid out as clips on its own track
(index 1 and up) of a chapter's story. Ducking under the narration is applied
when the book is mixed for export.

### Bed object

| Field | Type | Description |
|---|---|---|
| `id`, `book_id`, `chapter_id` | string | The bed, its book and its chapter |
| `kind` | string | `music`, `ambience` or `sfx` |
| `label` | string | Shown as the track name |
| `track_index` | integer | The story track its clips are on |
| `sound_id`, `prompt`, `model_id` | string or null | The library sound it plays, and the prompt and model it was generated from |
| `gain_db`, `fade_in_s`, `fade_out_s`, `loop` | mixed | Level, fades, and whether it repeats to fill its span |
| `mode` | string | `full`, `intro`, `outro`, `intro_outro` or `scene` |
| `intro_s` | number or null | Length of the intro and outro pieces |
| `anchor_segment_id`, `end_segment_id` | string or null | Where an SFX plays or a `scene` bed starts, and the last paragraph a `scene` bed plays under |
| `offset_s` | number | Seconds after the anchor |
| `duck` | object or null | `depth_db`, `attack_ms`, `release_ms`, `lookahead_ms`, `hold_ms`, `threshold_db`. `null` is no ducking |
| `status` | string | `generating`, `ready` or `failed`, with `error` |
| `segment_ids` | string[] | The bed's clips |
| `laid_out_s` | number | The narration length it was laid out against |
| `stale` | boolean | The narration is now a different length; lay it out again |

### Add a bed

`POST /api/audiobooks/<BOOK_ID>/chapters/<CHAPTER_ID>/beds`

Adds a bed from a library sound or a prompt.

| Name | Type | Required | Description |
|---|---|---|---|
| `<BOOK_ID>`, `<CHAPTER_ID>` | string | Yes | The book's and chapter's ids |
| `sound_id` or `prompt` | string | Yes, one | A library sound, or a description to generate (up to 2,000 characters) |
| `kind` | string | No | `music` (the default), `ambience` or `sfx` |
| `model_id` | string or null | No | The model for `prompt`. Default an installed music model, or a sound-effect model for ambience and SFX |
| `duration_s` | number | No | Length to generate, up to 300 seconds. Looping covers the rest |
| `label` | string | No | Up to 80 characters |
| `gain_db` | number | No | −40 to 24 |
| `fade_in_s`, `fade_out_s` | number | No | 0 to 60 |
| `loop` | boolean | No | |
| `mode` | string | No | As in the [bed object](#bed-object) |
| `intro_s` | number | No | 0.5 to 600 |
| `anchor_segment_id`, `end_segment_id` | string | No | As in the [bed object](#bed-object). Omit `end_segment_id` to play to the chapter's end |
| `offset_s` | number | No | −600 to 600 |
| `duck` | object or `false` | No | A partial `duck` object changes only the fields it names. `false` turns ducking off |

The defaults depend on `kind`:

| Kind | Gain | Fades in, out | Loop | Ducking |
|---|---|---|---|---|
| `music` | −18 dB | 3 s, 5 s | Yes | 12 dB, 250 ms attack, 600 ms release, 250 ms lookahead, 400 ms hold, −45 dB threshold |
| `ambience` | −24 dB | 4 s, 4 s | Yes | 6 dB, otherwise as music |
| `sfx` | −6 dB | None | No | None |

This request generates a quiet piano bed under a whole chapter:

```bash
curl -X POST "http://127.0.0.1:17494/api/audiobooks/<BOOK_ID>/chapters/<CHAPTER_ID>/beds" \
  -H 'Content-Type: application/json' \
  -d '{"kind": "music", "prompt": "slow solo piano, warm and sparse", "duration_s": 60}'
```

A successful response is `201 Created` with the
[bed object](#bed-object). A prompt starts a generation job: the bed comes
back with `status: "generating"` and becomes `ready`, with its clips placed,
when the job finishes. A failure leaves `status: "failed"` and `error`.

| Status | Cause |
|---|---|
| `400` | The named model does not generate from a prompt, or no suitable model is installed |
| `404` | No book has this id |
| `422` | Neither `sound_id` nor `prompt` is given (`Give a sound_id or a prompt.`) |

### Suggest beds

`POST /api/audiobooks/<BOOK_ID>/chapters/<CHAPTER_ID>/beds/suggest`

Proposes beds from the chapter's text. It creates nothing.

| Name | Type | Required | Description |
|---|---|---|---|
| `<BOOK_ID>`, `<CHAPTER_ID>` | string | Yes | The book's and chapter's ids |

This request asks for suggestions:

```bash
curl -X POST -H 'X-Soundbox: 1' \
  "http://127.0.0.1:17494/api/audiobooks/<BOOK_ID>/chapters/<CHAPTER_ID>/beds/suggest"
```

A successful response is `200 OK` with `{ source, suggestions, note }`.
`source` is `llm` when the prompt assistant read the chapter, and `heuristic`
when a keyword list did because the assistant is off or its reply was
unusable; `note` says which and why. Each suggestion has `kind`, `label`,
`prompt`, `mood`, `setting`, `start_paragraph_id`, `end_paragraph_id` (the
same paragraph for an SFX), `reason`, and quiet defaults in `gain_db`,
`duck_db` and `duration_s`.

To accept a suggestion, [add a bed](#add-a-bed) with its `prompt`, `kind`,
`gain_db` and `duck: { "depth_db": <DUCK_DB> }`, and for music and ambience
`mode: "scene"` with `anchor_segment_id` and `end_segment_id` set to its
paragraphs.

| Status | Cause |
|---|---|
| `404` | No book has this id |

### Other bed routes

| Method | Path | What it does |
|---|---|---|
| GET | `/api/audiobooks/<BOOK_ID>/beds` | The book's beds, each with `stale`. `?chapter_id` for one chapter |
| GET | `/api/audiobooks/<BOOK_ID>/beds/export-info` | `{ has_beds, include_beds_default, warnings }` for the export dialog. `?chapter_ids=a,b` limits it |
| POST | `/api/audiobooks/<BOOK_ID>/chapters/<CHAPTER_ID>/beds/layout` | Fit every bed in the chapter to the narration |
| PATCH | `/api/audiobooks/<BOOK_ID>/beds/<BED_ID>` | Change a bed. Its clips are laid out again unless only `duck` or `label` changed |
| POST | `/api/audiobooks/<BOOK_ID>/beds/<BED_ID>/layout` | Fit one bed |
| DELETE | `/api/audiobooks/<BOOK_ID>/beds/<BED_ID>` | Remove the bed and its clips, and its track if nothing else is on it. `204` |

## Listen and publish

`GET /api/audiobooks/<BOOK_ID>/listen` returns what a player needs: the book
with its `cover_url`, the cast, the listenable chapters with their audio and
paragraph timings, the total `duration_s`, any retail sample, the saved
progress and bookmarks. A chapter's audio is at
`.../listen/chapters/<CHAPTER_ID>/audio`, which serves the exported file when
there is one and a live mix otherwise, and honours `Range` so a player can
seek.

`PUT /api/audiobooks/<BOOK_ID>/progress` saves where a listener is. The body
takes `chapter_id`, `position_s`, and optionally `speed` (0.25 to 4),
`book_position_s` and `finished`. `GET` reads it and `DELETE` clears it.

This request saves a listener's place:

```bash
curl -X PUT "http://127.0.0.1:17494/api/audiobooks/<BOOK_ID>/progress" \
  -H 'Content-Type: application/json' \
  -d '{"chapter_id": "<CHAPTER_ID>", "position_s": 312.5}'
```

A successful response is `200 OK` with the saved progress. It returns `404`
when no book or chapter has the id.

`POST /api/audiobooks/<BOOK_ID>/publish/webplayer` writes a self-contained web
player folder and zip, and `POST .../publish/rss` writes a podcast feed. The
feed needs `base_url`, where the files will be hosted, and takes `encoding`
(`auto`, `mp3` or `wav`), `explicit`, `owner_email` and `zip`.

## Other routes

| Method | Path | What it does |
|---|---|---|
| PUT, GET | `/api/audiobooks/<BOOK_ID>/cover` | Set the cover from a raw PNG, JPEG, WebP or GIF body (up to 16 MB), or read it |
| GET | `/api/audiobooks/<BOOK_ID>/events` | Server-sent events when the book, its chapters, paragraphs, cast, notes, versions, takes, renders, exports or beds change. The stream ends with `deleted` when the book goes |
| POST | `/api/audiobooks/<BOOK_ID>/duplicate` | Copy a book. Body `{ title? }` |
| POST | `/api/audiobooks/<BOOK_ID>/chapters/<CHAPTER_ID>/paragraphs` | Add a paragraph: `text`, `kind` (`line` or `pause`), `duration_s`, `position`, `character_id`, `is_heading` |
| POST | `/api/audiobooks/<BOOK_ID>/chapters/<CHAPTER_ID>/paragraphs/reorder` | Body `{ ids }`, every paragraph of the chapter once |
| POST | `/api/audiobooks/<BOOK_ID>/paragraphs/<PARAGRAPH_ID>/split` | Split the text in two. Body `{ at }`, a character offset |
| POST | `/api/audiobooks/<BOOK_ID>/paragraphs/<PARAGRAPH_ID>/merge-next` | Join a paragraph with the one after it |
| DELETE | `/api/audiobooks/<BOOK_ID>/paragraphs/<PARAGRAPH_ID>` | Delete a paragraph |
| GET, POST, PATCH, DELETE | `/api/audiobooks/<BOOK_ID>/notes`, `.../paragraphs/<PARAGRAPH_ID>/notes`, `.../notes/<NOTE_ID>` | Review notes on paragraphs |
| GET, POST, DELETE | `/api/audiobooks/<BOOK_ID>/snapshots[/<SNAPSHOT_ID>]` | Saved versions of the text. `.../diff` compares one with now, `.../restore` goes back to it |
| POST | `/api/audiobooks/<BOOK_ID>/chapters/<CHAPTER_ID>/layout` | Space the chapter's narration with the book's pacing |
| GET, POST, PATCH, DELETE | `/api/audiobooks/<BOOK_ID>/bookmarks[/<BOOKMARK_ID>]` | Listening bookmarks |
| PUT | `/api/audiobooks/<BOOK_ID>/tags` | Shelf tags. Body `{ tags }` |
| GET | `/api/audiobooks/listen/shelf` | Every book with its listening progress |
| GET | `/api/audiobooks/classics`, POST `/api/audiobooks/import/classic` | The bundled public-domain works, and a preview of one |
| GET | `/api/audiobooks/ffmpeg` | Whether ffmpeg is available for export |
| POST | `/api/agent/plan`, `/api/agent/run` | The in-app assistant for a book. See [Plan an edit to a book](./API-ASSISTANT.md#plan-an-edit-to-a-book) |

## What's next

- [Make an audiobook](./AUDIOBOOKS.md) in the app.
- [Audiobook MCP tools](./MCP-AUDIOBOOKS.md) for an agent.
- [Trash endpoints](./API-TRASH.md) to restore a deleted book.
