# Trash endpoints

Deleting a [sound](./API-SOUNDS.md#delete-a-sound), a
[session](./API-SESSIONS.md#delete-a-session) or an
[audiobook](./API-AUDIOBOOKS.md#delete-a-book) moves it to the trash instead
of deleting it. It leaves every list, and nothing it owns is touched, files
included. A session takes the sounds made in it along, and a book its
chapters and voiced audio.

Anything in the trash for more than 30 days is deleted for good. The server
checks when it starts and every six hours after. A `DELETE` with
`?permanent=true` on the item's own route skips the trash.

Each endpoint lists the errors it returns itself. Any endpoint can also return
the [common errors](./API-ERRORS.md#common-errors).

## Trash item object

| Field | Type | Description |
|---|---|---|
| `kind` | string | `sound`, `session` or `book` |
| `id` | string | The id it had before it was deleted |
| `name` | string | A sound's name, a session's title or a book's title |
| `detail` | string or null | What goes with it, such as `12 sounds` for a session or `Jane Austen · 4 chapters` for a book. `null` for a sound |
| `deleted_at` | string | ISO 8601 time it went to the trash |
| `purge_at` | string | ISO 8601 time it will be deleted for good |
| `size_bytes` | integer or null | Its audio on disk. `null` for a book |

## List the trash

`GET /api/trash`

Returns what is in the trash, newest first. This endpoint takes no
parameters.

This request lists the trash:

```bash
curl "http://127.0.0.1:17494/api/trash"
```

A successful response is `200 OK` with how long the trash keeps things and
an array of [trash items](#trash-item-object):

```json
{
  "days": 30,
  "items": [
    {
      "kind": "sound",
      "id": "3f6c1d2e-8a9b-4c0d-9e1f-2a3b4c5d6e7f",
      "name": "Door slam 01",
      "detail": null,
      "deleted_at": "2026-11-30T09:12:44.000Z",
      "purge_at": "2026-12-30T09:12:44.000Z",
      "size_bytes": 529244
    }
  ]
}
```

This endpoint returns only the common errors.

## Restore an item

`POST /api/trash/<KIND>/<ID>/restore`

Takes one thing out of the trash, as it was. A session comes back with its
sounds, and a book with its chapters and voiced audio.

| Name | Type | Required | Description |
|---|---|---|---|
| `<KIND>` | string | Yes | `sound`, `session` or `book` |
| `<ID>` | string | Yes | The item's id |

This request restores a sound:

```bash
curl -X POST -H 'X-Soundbox: 1' \
  "http://127.0.0.1:17494/api/trash/sound/<SOUND_ID>/restore"
```

A successful response is `200 OK`:

```json
{
  "restored": true,
  "kind": "sound",
  "id": "3f6c1d2e-8a9b-4c0d-9e1f-2a3b4c5d6e7f"
}
```

| Status | Cause |
|---|---|
| `404` | It is not in the trash (`Not in the trash`) |
| `422` | `<KIND>` is not `sound`, `session` or `book` |

## Delete an item for good

`DELETE /api/trash/<KIND>/<ID>`

Deletes one thing in the trash now, files included. It only deletes something
that is already in the trash.

> [!WARNING]
> This cannot be undone.

| Name | Type | Required | Description |
|---|---|---|---|
| `<KIND>` | string | Yes | `sound`, `session` or `book` |
| `<ID>` | string | Yes | The item's id |

This request deletes one sound for good:

```bash
curl -X DELETE -H 'X-Soundbox: 1' \
  "http://127.0.0.1:17494/api/trash/sound/<SOUND_ID>"
```

A successful response is `204 No Content`.

| Status | Cause |
|---|---|
| `404` | It is not in the trash |
| `409` | A sound, or a sound in the session, is on a story's timeline. `detail` names the story |
| `422` | `<KIND>` is not `sound`, `session` or `book` |

## Empty the trash

`DELETE /api/trash`

Deletes everything in the trash now. This endpoint takes no parameters.

> [!WARNING]
> This cannot be undone.

This request empties the trash:

```bash
curl -X DELETE -H 'X-Soundbox: 1' "http://127.0.0.1:17494/api/trash"
```

A successful response is `200 OK` with how many items were deleted:

```json
{
  "deleted": 7
}
```

A sound placed on a story's timeline after it was trashed is skipped and stays in
the trash, with any session holding it. Take it off the timeline and empty the
trash again. This endpoint returns only the common errors.

## What's next

- [Restore from the Trash](./LIBRARY.md#restore-from-the-trash) in the app.
- [`mirli.list_trash` and `mirli.restore_from_trash`](./MCP-SOUNDS.md#mirlilist_trash) for an agent.
