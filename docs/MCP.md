# MCP server reference

Mirli exposes its generation pipeline over [MCP](https://modelcontextprotocol.io). An agent can generate sound effects,
music and speech as part of a larger task, and arrange longer pieces on a timeline it can return to later.

The MCP server runs inside the main Mirli process, on the same port as the app and the HTTP API. There is no separate
daemon, so Mirli has to be running for a client to connect. The endpoint, on the default port:

```text title="Endpoint"
http://127.0.0.1:17494/mcp
```

This reference covers the transports and every tool. To connect a particular assistant, see
[Connect an AI agent to Mirli](./CONNECT-AGENT.md); for call orders written for agents, see
[Sequence story calls](./AGENTS-STORY-CALLS.md).

## Pages

| Page | What it covers |
|---|---|
| [Transports](./MCP-CONNECT.md) | Streamable HTTP, the stdio bridge, access tokens, allowed hosts, progress notifications |
| [Sound tools](./MCP-SOUNDS.md) | `generate`, `separate`, `master`, `clean_speech`, `repair_sound`, `enhance_prompt`, `list_models`, the library and trash tools, `search_docs` |
| [Voice and story tools](./MCP-STORIES.md) | `list_voices`, `speak`, model selection, `delivery`, and the nine story tools |
| [Studio tools](./MCP-STUDIO.md) | Lanes, the device rack, and reading and editing the open studio |
| [Audiobook tools](./MCP-AUDIOBOOKS.md) | Import, cast, edit, voice, beds, and master and export a book |
| [Skills and call logs](./MCP-SKILLS.md) | The bundled skills, call attribution, the call log and OpenTelemetry |

## The tools

There are sixty-five tools in eleven groups. Every name is prefixed `soundbox.`, which this table leaves off.

| Group | Tools | Page |
|---|---|---|
| Sounds | `generate`, `separate`, `master`, `clean_speech`, `repair_sound`, `make_variants`, `list_variation_sets`, `save_variation_set`, `enhance_prompt`, `list_models`, `list_sounds`, `get_sound`, `find_similar_sounds`, `delete_sound`, `list_export_presets`, `export_sounds`, `batch_sounds` | [Sound tools](./MCP-SOUNDS.md) |
| Trash | `list_trash`, `restore_from_trash` | [Sound tools](./MCP-SOUNDS.md#soundboxlist_trash) |
| Voices | `list_voices`, `design_voice`, `speak` | [Voice and story tools](./MCP-STORIES.md#voices) |
| Stories | `create_story`, `list_stories`, `get_story`, `add_lines`, `update_line`, `speak_story`, `delete_line`, `split_line`, `export_story` | [Voice and story tools](./MCP-STORIES.md#stories) |
| Video | `attach_video`, `get_video_frames`, `add_markers`, `remove_marker`, `export_video` | [Voice and story tools](./MCP-STORIES.md#video) |
| Arrangement | `open_in_studio`, `mix_track`, `remove_track`, `add_device`, `set_device`, `remove_device` | [Studio tools](./MCP-STUDIO.md#arrangement) |
| The open studio | `studio_context`, `studio_apply` | [Studio tools](./MCP-STUDIO.md#the-open-studio) |
| Audiobooks | `create_audiobook`, `import_manuscript`, `list_audiobooks`, `get_audiobook`, `delete_audiobook`, `set_character_voice`, `add_pronunciation` | [Audiobook tools](./MCP-AUDIOBOOKS.md#books) |
| Book text | `edit_paragraph`, `cast_paragraphs`, `lock_paragraphs`, `split_paragraph`, `merge_paragraphs`, `find_replace`, `add_chapter`, `edit_chapter`, `move_chapter`, `delete_chapter` | [Audiobook tools](./MCP-AUDIOBOOKS.md#paragraphs) |
| Voicing and export | `render_audiobook`, `add_bed`, `master_and_export_audiobook` | [Audiobook tools](./MCP-AUDIOBOOKS.md#voicing-and-export) |
| Documentation | `search_docs` | [Sound tools](./MCP-SOUNDS.md#soundboxsearch_docs) |

Fifteen of them wait on a render, a split or an export before they answer: `generate`, `separate`, `master`, `clean_speech`, `design_voice`, `speak`,
`speak_story`, `export_story`, `export_video`, `export_sounds`, `batch_sounds`, `open_in_studio`, `render_audiobook`,
`master_and_export_audiobook`, and `add_bed` with a prompt. They send [progress notifications](./MCP-CONNECT.md#progress-and-timeouts) while they wait.
`delete_sound` and `delete_audiobook` move things to the trash, where `restore_from_trash` brings them back. Five
remove something for good: `delete_line`, `remove_track`, `remove_marker`, `delete_chapter`, and `studio_apply` when it carries
`delete_clip` with `allow_delete`.

Every tool carries MCP annotations that clients use to decide when to ask before a call. Sixteen only read
(`readOnlyHint`). Twenty-five add something new and change nothing already there (`destructiveHint: false`), such as
`generate`, `repair_sound` and `export_sounds`. The other twenty-four change or delete something that exists
(`destructiveHint: true`). The table is `TOOL_ANNOTATIONS` in `server/src/mcp/server.ts`.

The authority is `server/src/mcp/server.ts`: the `MCP_TOOLS` table for names and descriptions, and the zod
`inputSchema` on each `registerTool` call for arguments. Where these pages and that file disagree, the file is right.
The site's tool list and the app's MCP reference read `app/src/content/mcp/tools.ts`, which is derived from it.

## Results

A tool answers with one text content block, nearly always pretty-printed JSON. The exception is `enhance_prompt`,
which explains itself in plain text when the prompt assistant is off. A failure comes back as a tool error whose
text says what to do. A result that names a sound carries its
**absolute filesystem path**, so the agent can pass it to ffmpeg or copy it into a project with its own file tools.
Over the stdio bridge a sound comes back as the HTTP API's object instead, with a `file` URL such as
`/files/<SOUND_ID>.wav` and no path. See [Stdio bridge](./MCP-CONNECT.md#stdio-bridge).

## Related

- [HTTP API](./API.md): the same operations as REST endpoints, including `/api/mcp/status` and `/api/mcp/calls`.
- The bundled skills in `server/skills/` teach an agent how to use these tools. See
  [Skills](./MCP-SKILLS.md#skills).
