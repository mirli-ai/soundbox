# Find and manage your sounds

To open the library, click **Library** in the sidebar.

![The Library page with the ⋯ menu open for Vault door slam, showing Split into stems, Open in Studio, Rename, Download, Open in Finder and Delete](../site/public/docs/making/docs-making-library-menu.webp)

## Find a sound

- To see one kind of sound, click the **All**, **Music**, **SFX** or **Speech**
  tab.
- To search names, prompts and tags, enter text in the search box.
- To narrow the list, use the **Tag** and **Model** filters. On a phone, select **Filters** first.
- To see older sounds, scroll down. The list loads more as you go.
- To see only the sounds you starred, click **Favourites**.
- To see only what an AI agent made for you, click **By agents**.

## Find similar sounds

To see the sounds in your library that sound most like one of them, click **⋯**
on its row, and then select **Find similar**. The nearest comes first. Turn on
**Include its versions** to also see what it was made from, and the edits,
masters and stems made from it.

Mirli compares the audio, not names or prompts: the timbre, how the sound
starts and dies away, its length, and whether it has a pulse. A louder or
quieter copy counts as the same. It doesn't know what a sound is, so rain and
applause can come out alike. It compares 30 seconds from where the sound
starts, and a silent sound has nothing to compare.

This needs no model and no download. Each sound is measured once, in the
background: soon after Mirli starts, and after you make or import one. Until
then, the page says how many sounds are left to check.

The measurements are the kind
[Freesound's similarity search](https://essentia.upf.edu/freesound_extractor.html)
began with: mel-frequency cepstral coefficients, the centre, spread and
flatness of the spectrum, and the shape of the envelope. How much each counts
is our own choice. The scale comes from the 571 effects in Mirli's own sound
effects library.

## Play a sound and see its details

1. To play a sound, click its row. It plays in the player bar.
2. To see how it was made, click **⋯** on the row, and then select **Details**.
   A panel opens on the right with the waveform and the edit tools, its stems,
   and the settings that made it. To rename the sound, click its name in the
   panel.
3. To open the sound's own page, with its editing tools, select **Open full
   page** from the same menu.

The details panel sits beside the page rather than over it, so the list stays
usable: open another sound's details and the panel shows that one instead,
and the player keeps playing. On a narrow window the panel covers the page.
To make it wider or narrower, drag its left edge; this browser remembers the
width. Voices in Voice Lab, models on the **Models** page and classics in
**Listen > Explore** open in the same panel.

What the panel shows is part of the page address (`?detail=sound:<SOUND_ID>`),
so **Back** closes it, **Forward** opens it again, and a copied link opens the
page with the panel showing. <kbd>Esc</kbd> or the close button also closes
it.

## Rename, favourite, download or delete a sound

In the row's **⋯** menu, select **Rename**, **Add to favourites**,
**Download** or **Delete**. **Delete** moves the sound to the Trash at once,
without asking. A message appears with an **Undo** button for a few seconds.
After that, see [Restore from the Trash](#restore-from-the-trash).

![Deleting Glass shatter from its ⋯ menu, the toast with Undo, and the sound back in the list after Undo](../site/public/docs/gifs/undo-delete.gif)

Deleting a session in the sidebar works the same way, and takes the sounds
made in it along.

## File sounds into projects

A project is a folder you file sounds into, such as everything for one game or
one episode.

1. In the sidebar, click **Projects**.
2. Click **New project**.
3. Enter a name for the project, and then press <kbd>Enter</kbd>.
4. In the library, on a sound's row, click the folder icon, and then select the
   project.
5. To see everything in a project, click it on the **Projects** page.

To file new sounds as you make them, set the **Project** box in the **Create**
panel. Deleting a project keeps its sounds; they stay in the library, unfiled.

## Find the files on your computer

- To show a sound's file, open its row's **⋯** menu and select **Open in File
  Explorer** (**Open in Finder** on a Mac).
- To see or change where new sounds are written, go to
  **Settings > Storage > Sounds folder**. **Browse** moves the folder, and your
  existing sounds move with it.
- To choose what **Download** gives you, go to
  **Settings > Sound & files > File format**. WAV keeps full quality; MP3, OGG
  Vorbis and Opus are smaller and need ffmpeg installed. Without it, MP3 gives
  you the WAV, and OGG and Opus say what is missing.
- To get files ready for a game engine, the web or a phone app, see
  [Export presets](./EXPORT-PRESETS.md).

## Restore from the Trash

Deleted sounds, sessions and audiobooks stay in the Trash for 30 days. That
includes things an AI agent deleted over MCP, which show no **Undo** message.

1. In the sidebar footer, beside **Settings** and **Activity**, click
   **Trash**. Each entry shows what it was, when it was deleted and how many
   days are left.
2. Click **Restore** on an entry. It comes back as it was: a session with its
   sounds, an audiobook with its chapters and voiced audio.

![The Trash page with a deleted audiobook, when it was deleted and the days left, and its Restore and Delete forever buttons](../site/public/product/app-trash.webp)

After 30 days an item is deleted for good, with its file.

> [!WARNING]
> **Delete forever** on one entry and **Empty trash** delete now and cannot be
> undone. Each asks once, on the button itself. A sound placed on a story's
> timeline in the studio can't be moved to the Trash or deleted for good;
> Mirli names the story that uses it, so take the sound off that timeline
> first. Deleting a sound for good never deletes a clip derived from it.

## Spot a failed sound

Mirli checks every render as it is saved: silence, clipping, a level that is
too loud, and, for speech with a transcription model installed, words that
don't match the script. A silent or clipped sound is made once more with a new
seed. If that one fails too, Mirli keeps it and labels it in the list.

![Two rows of the SFX list: Coin pickup, and Thunder crack with a red Clipped label and Repair before its model name](../site/public/docs/making/docs-making-quality.webp)

The label is **Silent**, **Clipped**, **Garbled** or **Too loud**. Hover it for
what the check found, then generate the sound again.

A **Clipped** sound can also be mended: click **Repair** next to the label. A
sound with many clicks is labelled **Clicks** and has the same button. The
repaired version is checked and saved beside the original. See
[Clean up and repair a sound](./LIBRARY-CLEAN-UP.md).

## Back up your library

Copy the folder shown in **Settings > Storage > Data directory**, and the sounds
folder too if you moved it. Together they hold your sounds and the library
itself, which cannot be downloaded again. Models are kept separately and can be
downloaded again.

## What's next

- [Change many sounds at once](./BATCH.md): repair, trim, level, convert or split a selection or a folder.
- [Vary a sound for a game](./VARIATION-SETS.md): quick variations, and sets a game plays at random.
- [Edit a sound and split stems](./LIBRARY-EDITING.md).
- Arrange your sounds on a timeline in the [studio](./STUDIO.md).
- [Make sound effects](./GENERATING-SFX.md) or [make music](./GENERATING-MUSIC.md).
