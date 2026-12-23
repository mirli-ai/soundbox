# Export the mix

![The studio header with the Export button highlighted, beside the layout button and the Panels menu](../site/public/docs/studio/export.webp)

## Before you begin

- Read or place at least one clip with audio. **Export** stays unavailable until the story has one.

## Export a story

1. Optional: to keep the level exactly as you hear it, go to **Settings > Sound & files** and turn off
   **Normalise loudness**.
2. In the studio header, click **Export**.
3. Optional: under **Master**, select **Warm**, **Balanced** or **Bright**, and then a loudness level. See
   [Master a song](./LIBRARY-EDITING.md#master-a-song).
4. Click **Export**. A progress card appears while the mix is made.
5. Wait for the message *Story exported to the library*. The card shows the new sound, named after the story, with
   a player.

With a master selected, the library gets two sounds: the plain mix, and the master made from it.

The export leaves out muted clips, muted tracks and every unsoloed track once any track is soloed. Each track's
device rack is applied after clip gain and before the track's volume, as the timeline plays it. Bypassed devices are
skipped, and reverb and delay tails ring on past the last clip. The server renders the devices with its own DSP, so
the file sounds the same as playback but is not bit-for-bit identical.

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
