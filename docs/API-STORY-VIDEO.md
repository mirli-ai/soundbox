# Story video endpoints

A story can have one video behind it, and named markers on its timeline. Story
time is video time: a clip at 4.2 seconds is heard 4.2 seconds into the
picture. Agents reach the same work through the
[MCP tools](./MCP-STORIES.md#video). The steps in the app are in
[Score a video](./STUDIO-VIDEO.md).

Each endpoint lists the errors it returns itself. Any endpoint can also return
the [common errors](./API-ERRORS.md#common-errors).

## Picture object

| Field | Type | Description |
|---|---|---|
| `video` | object or null | The attached [video](#video-object) |
| `markers` | object[] | Every marker, earliest first: `id`, `at_s` and `name` |

## Video object

| Field | Type | Description |
|---|---|---|
| `id` | string | The video's id |
| `story_id` | string | Its story |
| `name` | string | The file name it was added with |
| `url` | string | Where the file is served, with byte ranges |
| `mime` | string | Its content type |
| `size_bytes` | integer | Its size |
| `duration_s` | number | Its length, up to 900 |
| `width`, `height` | integer | Its size on screen, in pixels |
| `fps` | number or null | Its frame rate |
| `codec` | string | The picture's codec, such as `avc` |
| `audio` | string | `none`: it has no sound. `pending`: its sound is not in the library yet. `ready`: its sound is in the library |
| `audio_sound_id` | string or null | The library sound its own audio became |
| `created_at` | string | ISO 8601 time |

## Get the video and markers

`GET /api/stories/<STORY_ID>/video`

Returns `200 OK` with the [picture object](#picture-object). `video` is `null`
when the story has none.

| Status | Cause |
|---|---|
| `404` | No story has this id |

## Attach a video

`POST /api/stories/<STORY_ID>/video`

Takes the file as the request body, with its own `video/…` content type, and
replaces any video that was there. MP4, MOV, WebM or MKV, up to 15 minutes and
2 GB.

| Name | Type | Required | Description |
|---|---|---|---|
| `<STORY_ID>` | string | Yes | The story's id |
| `?name` | string | No | The name to show. Default `Video` |

This request attaches a video:

```bash
curl -X POST \
  "http://127.0.0.1:17494/api/stories/<STORY_ID>/video?name=trailer.mp4" \
  -H 'Content-Type: video/mp4' \
  --data-binary @trailer.mp4
```

A successful response is `201 Created` with the [picture object](#picture-object).

| Status | Cause |
|---|---|
| `400` | The body is not a video, has no picture, is longer than 15 minutes, or there is no disk space for it |
| `404` | No story has this id |
| `413` | The file is larger than 2 GB |

## Add the video's own sound

`POST /api/stories/<STORY_ID>/video/<VIDEO_ID>/audio`

Puts a video's own sound in the library and on a free lane at 0:00. The body is
a WAV that starts where the picture starts. An open studio sends it while
`audio` is `pending`.

| Name | Type | Required | Description |
|---|---|---|---|
| `<STORY_ID>`, `<VIDEO_ID>` | string | Yes | The story and its video |
| `?none` | string | No | `1`, with no body: the sound track turned out to be empty |

A successful response is `201 Created` with the [picture object](#picture-object),
or `200 OK` with `?none=1`.

| Status | Cause |
|---|---|
| `400` | The body is not a WAV, or is longer than a video can be |
| `404` | No such video in this story |
| `409` | The sound is already in |

## Remove the video

`DELETE /api/stories/<STORY_ID>/video`

Takes the video off the story with the clips of its original sound. It can be
put back for a day. A successful response is `204 No Content`.

| Status | Cause |
|---|---|
| `404` | No story has this id, or the story has no video |

## Put a video back

`POST /api/stories/<STORY_ID>/video/<VIDEO_ID>/restore`

Puts back a video that was removed or replaced, with the clips that went with
it. Returns `200 OK` with the [picture object](#picture-object).

| Status | Cause |
|---|---|
| `404` | No such video in this story, or its file has been cleared |

## Get the video file

`GET /api/stories/<STORY_ID>/video/<VIDEO_ID>/file`

Returns the file. Byte ranges are supported.

| Status | Cause |
|---|---|
| `404` | No such video in this story |

## Add, change or delete a marker

| Request | Body | Response |
|---|---|---|
| `POST /api/stories/<STORY_ID>/markers` | `at_s`, and optionally `name` and `id` (a UUID) | `201 Created` with the marker |
| `POST /api/stories/<STORY_ID>/markers` | `markers`: 1 to 500 of the same objects | `201 Created` with `markers` |
| `PATCH /api/stories/<STORY_ID>/markers/<MARKER_ID>` | `at_s`, `name` or both | `200 OK` with the marker |
| `DELETE /api/stories/<STORY_ID>/markers/<MARKER_ID>` | None | `204 No Content` |
| `POST /api/stories/<STORY_ID>/markers/delete` | `ids`: 1 to 500 marker ids | `204 No Content` |

`at_s` is from 0 to 86,400. `name` is up to 80 characters; without one the
marker is numbered. A story can have up to 500 markers.

```bash
curl -X POST "http://127.0.0.1:17494/api/stories/<STORY_ID>/markers" \
  -H 'Content-Type: application/json' \
  -d '{"at_s": 4.2, "name": "Door closes"}'
```

| Status | Cause |
|---|---|
| `400` | The story would have more than 500 markers |
| `404` | No such story or marker |
| `422` | A field is missing or out of range |

## Export the video

`POST /api/stories/<STORY_ID>/video/export`

Starts an `export` job that writes the video with the story's mix as its sound.
The picture is copied, not re-encoded, and keeps its length. Muted clips and
lanes are left out, as in [Export a story](./API-STORIES.md#export-a-story).

| Name | Type | Required | Description |
|---|---|---|---|
| `<STORY_ID>` | string | Yes | The story's id |
| `mastering` | object or null | No | `character` and `loudness`, as in [Master a sound](./API-SOUNDS.md#master-a-sound) |
| `region` | object or null | No | `from_s` and `to_s`. The job then makes a WAV of that stretch of the mix and no video. The studio puts the picture to it |
| `without_original` | boolean | No | Export although the video's `audio` is `pending`, so without its own sound. Default `false` |
| `keep` | boolean | No | Write the video to `exports/videos` in the data folder, where it stays, and takes up space, until you delete it. Ignored with `region`. Default `false` |

A successful response is `202 Accepted` with a `job_id`. The finished job's
`result.export` is the file, or `null` for a region with nothing to hear:

| Field | Type | Description |
|---|---|---|
| `kind` | string | `video`, or `mix` for a region |
| `url` | string | Where to download it. Without `keep`, the file is deleted after a day |
| `file_name` | string | A suggested file name |
| `size_bytes`, `duration_s` | number | Its size and length |
| `path` | string | Where it is on the server's disk |

| Status | Cause |
|---|---|
| `400` | The story has no video, its `audio` is `pending`, or `region` holds none of it |
| `404` | No story has this id |

## Reveal an exported video

`POST <URL>/reveal`, where `<URL>` is the export's `url`

Opens the operating system's file manager on the server's machine, with the
video selected.

```bash
curl -X POST -H 'X-Soundbox: 1' \
  "http://127.0.0.1:17494/api/stories/<STORY_ID>/video/exports/<FILE>/reveal"
```

A successful response is `204 No Content`.

| Status | Cause |
|---|---|
| `403` | The server's capabilities turn `reveal` off |
| `404` | The file is gone |
| `501` | The machine has no file manager |
