# Export the mix

![The studio header with the Export button highlighted, beside the layout button and the Panels menu](../site/public/docs/studio/export.webp)

If the story has a video, the same dialog can also save
[the video with its new sound](./STUDIO-VIDEO.md#export-the-video). Select **Audio** there to follow these steps.

## Before you begin

- Read or place at least one clip with audio, or add a video. **Export** stays unavailable until the story has one.

## Export a story

1. Optional: to keep the level exactly as you hear it, go to **Settings > Sound & files** and turn off
   **Normalise loudness**.
2. In the studio header, click **Export**.
3. Optional: under **Master**, select **Warm**, **Balanced** or **Bright**, and then a loudness level. See
   [Master a song](./LIBRARY-EDITING.md#master-a-song).
4. Click **Export**. A progress card appears while the mix is made.
5. Wait for the message *Story exported to the library*. The card shows the new sound, named after the story, with
   a player.
4. Optional: to save it as WAV, OGG Vorbis, Opus or MP3 for a game engine, the web or mobile, select **Export…** in
   the card's **⋯** menu. See [Export presets](./EXPORT-PRESETS.md).

With a master selected, the library gets two sounds: the plain mix, and the master made from it.

The export leaves out muted clips, muted tracks and every unsoloed track once any track is soloed. Each track's
device rack is applied after clip gain and before the track's volume, as the timeline plays it. Bypassed devices are
skipped, and reverb and delay tails ring on past the last clip. The server renders the devices with its own DSP, so
the file sounds the same as playback but is not bit-for-bit identical.

## Export captions

Once a line with text has been read, a captions button appears beside **Export**.

1. Click the captions button.
2. Optional: turn off **Speaker names**.
3. Select **SRT** or **VTT**. The file downloads.

Captions are timed to the exported mix and leave out the same muted and unsoloed clips. Only lines with text are
captioned, so sound effects and music are not. Long lines are split into cues of up to two rows. Lines spoken at once
get overlapping cues.

Each cue's time is worked out from its share of the line's text, not from word timings. On a trimmed clip, that also
decides which words are left out, so check those cues against the audio.

A split clip keeps all its text on the first half. Captions follow the second half if you move it later or mute it.
Two limits:

- If you trim a line and then split it, the words you trimmed off come back into its captions.
- If you delete the second half, the whole text is timed over the first half.

## Delete a story

> [!WARNING]
> **Delete story and its audio** also deletes the sounds the story generated. You cannot undo it.

1. In the studio header, click the three-dot icon.
2. Select **Delete story, keep audio** to remove only the arrangement, or **Delete story and its audio** to remove
   the generated sounds too.

![The studio header's three-dot menu with Delete story, keep audio and Delete story and its audio](../site/public/docs/studio/story-menu.webp)

## What's next

- [Your library](./LIBRARY.md) to find, download or reuse the exported sound.
- [Mix the tracks](./STUDIO-MIXING.md) to change the balance and export again.
