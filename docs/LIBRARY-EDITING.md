# Edit a sound and split stems

To open a sound's full page, in the library, click **⋯** on its row and select
**Open full page**.

![A sound's full page: title, prompt and tags, Open in Studio and Split into stems, then the waveform with the Selection and Whole clip tools](../site/public/docs/making/docs-making-sound-page.webp)

## Edit a sound

Every edit saves a new version and leaves the original in your library.

1. If you want **Trim** or **Repaint**, drag across the waveform on the sound's
   full page to select a range. These two tools act only on a selection.
2. In the **Selection** or **Whole clip** group, click the tool. **Trim** and
   **Reverse** apply at once, and the new version opens.
3. For the other tools, set the value in the box that opens, and then click its
   apply button, such as **Apply gain** or **Apply pitch shift**. The new
   version opens.

| Tool | Acts on | What it does |
| --- | --- | --- |
| **Trim** | Selection | Keeps the selection and drops the rest. |
| **Repaint** | Selection | Makes the selection again and keeps the rest. Needs a model that can repaint. |
| **Reverse** | Whole clip | Plays it backwards. |
| **Volume** | Whole clip | Turns it up or down in dB, or evens its loudness to a target. |
| **EQ** | Whole clip | Cuts rumble below a frequency, or hiss above one. |
| **Pitch & speed** | Whole clip | Shifts the pitch without changing the length, or the speed without changing the pitch. |

## Master a song

Mastering sets the tone, dynamics, stereo width and loudness of a finished mix. The master is a new sound; the
original is not changed.

1. Click **⋯** on the sound and select **Master…**.
2. Select a character and a loudness level.
3. Click **Master**. When it is done, the dialog shows the master beside the original.
4. Click the play icon, and then switch between **Original** and **Master**. Both play at the same loudness.

| Character | What it does |
| --- | --- |
| **Warm** | Fuller lows, softer highs, firmer compression. |
| **Balanced** | Light compression and a little width, with the tone left close to the mix. |
| **Bright** | More top end, a wider image and slightly leaner lows. |

| Loudness | Target |
| --- | --- |
| **Low** | -16 LUFS |
| **Medium** | -14 LUFS |
| **High** | -11 LUFS |

Every master keeps its true peak at or below -1 dBTP. A very peaky sound, such as a few isolated clicks, can land
under its target, because the limiter stops at that ceiling. The master's page shows the measured integrated
loudness, true peak and loudness range, and the same comparison. Silence and clips under 0.4 seconds can't be
mastered.

To master a studio project, see [Export the mix](./STUDIO-EXPORT.md).

## Split a track into stems

Splitting separates a track into **stems**: vocals, drums, bass and other. Each
stem you keep becomes its own sound.

Before you begin, download a separator model on the **Models** page. Only an
original can be split, not a stem or an edited version.

1. On a music track's full page, click **Split into stems**. For other sounds,
   click **⋯** and select **Split into stems…**.
2. To leave a stem out, click it to clear its check mark.
3. If you left any out, select what happens to them: **Scrap them** (they are
   never written) or **Keep as one** (they are summed into one "rest" track).
4. Click **Split**. To get one studio lane per stem instead, click **Split and
   open in Studio**.

![The Split into stems dialog with Vocals cleared and the choice between Scrap them and Keep as one](../site/public/docs/making/docs-making-stems.webp)

The stems appear on the track's full page, with **Open stems in Studio**.

## What's next

- Put your edits or stems on a timeline in the [studio](./STUDIO.md).
- [Find and manage your sounds](./LIBRARY.md) in the library.
- [Make music and write lyrics](./GENERATING-MUSIC.md) with stems split as it renders.
