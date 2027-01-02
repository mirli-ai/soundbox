# About AI agents in Mirli

Mirli can be driven by an AI assistant as well as by you. An assistant such as Claude Code, Cursor or Codex can make
sound effects and music, voice a script with your saved voices, lay it out in the studio, and edit the studio you have
open, all on your own computer. Everything it makes lands in your library, and the **Agents** page shows each assistant
that has connected and every request it made.

## What an assistant can do

- **Make sounds for a project.** Effects, ambience and music written straight into the project's folders, including a
  full sound pass over a game: every event that needs a sound, made and named.
- **Voice a scene.** Lines written, cast to your saved voices, read aloud and laid out on a timeline you can open in
  the studio.
- **Arrange and mix.** Name, mute and level lanes, and put effects on them.
- **Edit the studio you have open.** Changes go through the studio's own controls, so you can undo them as if you had
  made them. Deletes are held for a separate confirmation.
- **Answer questions about Mirli,** from these docs.

## Which one should I use?

Mirli offers three ways to hand work to software instead of clicking through it yourself.

| | MCP | HTTP API | The studio's **Chat** panel |
|---|---|---|---|
| Who drives it | An AI assistant you already use | A script or program you write | You, typing in the studio |
| Good for | Sound for a whole project, voiced scenes, work that spans your code and Mirli | Pipelines, batch jobs, other apps | Quick edits to the timeline in front of you |
| Needs | Mirli running, and the assistant connected once | Mirli running, and some code | The prompt assistant turned on in **Settings** |
| Can do | 65 tools: sounds, speech, stories, video, mixing, the open studio | Everything the app does | Edits, new takes and lines on the open timeline |
| Start here | [Connect an AI agent to Mirli](./CONNECT-AGENT.md) | [HTTP API](./API.md) | [The studio](./STUDIO.md) |

## Where things are

- To connect an assistant, follow [Connect an AI agent to Mirli](./CONNECT-AGENT.md).
- Developers building on the tools can read the [MCP server reference](./MCP.md).
- Worked examples for the assistant itself are in the Recipes: [Do a sound pass for a game](./AGENTS-SOUND-PASS.md),
  [Voice a scene](./AGENTS-VOICE-SCENE.md), [Sequence story calls](./AGENTS-STORY-CALLS.md), the
  [studio action vocabulary](./AGENTS-STUDIO-ACTIONS.md) and [Troubleshoot agent calls](./AGENTS-TROUBLESHOOTING.md).
