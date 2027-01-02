# Export the mix

![The studio header with the Export button highlighted, beside the layout button and the Panels menu](../site/public/docs/studio/export.webp)

If the story has a video, the same dialog can also save
[the video with its new sound](./STUDIO-VIDEO.md#export-the-video). Select **Audio** there to follow these steps.

## Before you begin

- Read or place at least one clip with audio, or add a video. **Export** stays unavailable until the story has one.

## Export a story

1. Optional: to keep the mix at its own level, go to **Settings > Sound & files** and turn off
   **Normalise loudness**. The file is still turned down if its peaks would clip.
2. In the studio header, click **Export**.
3. Under **File**, select **WAV**, **MP3** or **OGG**. MP3 and OGG need [ffmpeg](https://ffmpeg.org) on the computer
   Mirli runs on.
4. Optional: under **Master**, select **Warm**, **Balanced** or **Bright**, and then a loudness level. See
   [Master a song](./LIBRARY-MASTER.md).
5. Click **Export**. A progress card appears while the mix is made.
6. When it is done, a row shows the file, named after the story, and its folder. Click **Show file** to open the
   folder, or **Download** to save a copy. The sound is in your library too, with a player below the row.
7. Optional: for a game engine, the web or mobile, select **Export…** in the card's **⋯** menu. See [Export presets](./EXPORT-PRESETS.md).

With a master selected, the library gets two sounds: the plain mix, and the master made from it.

The export leaves out muted clips, muted tracks and every unsoloed track once any track is soloed. Each track's
device rack is applied after clip gain and before the track's volume, as the timeline plays it. Bypassed devices are
skipped, and reverb and delay tails ring on past the last clip. The server renders the devices with its own DSP, so
the file sounds the same as playback but is not bit-for-bit identical.

## Export stems

Stems are the tracks as separate files, for finishing in another editor.

1. In the studio header, click **Export**.
2. Under **Format**, select **Stems**.
3. Click **Export**. A zip downloads when it is ready.

The zip has a 24-bit WAV for each track you can hear, named after the track, and *Mix.wav*. They all start at 0:00 and
have the same length, which is the video's if the story has one, so they line up when you place them at the start.
Devices and volumes are included, and the tracks add up to the mix. The mix is as loud as an
export without a master, and every file is turned up or down by the same amount.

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
