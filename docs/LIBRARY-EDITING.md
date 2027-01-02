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

## Clean up speech

Take background noise, hum and echo out of a recording of someone speaking,
for example before you make a voice from it. The clean version is a new sound;
the original is not changed.

1. Click **⋯** on the recording and select **Clean up speech…**.
2. Turn on what you want to remove.
3. Click **Clean up**. When it is done, click **Open** in the message.

| Option | What it does |
| --- | --- |
| **Background noise** | Removes fans, hiss, traffic and typing. Needs audio.cpp, and downloads an 11 MB model the first time. |
| **Mains hum** | Removes the steady hum of power lines at 50 or 60 Hz. A recording without hum is left as it is. Needs a recording of 3 seconds or more. |
| **Room echo** | Turns the echo down. It does not remove a strong echo. Needs 1 second or more. |

It is made for speech. Music loses detail, because the noise remover takes
instruments for noise. Recordings can be up to 30 minutes long (less above 48 kHz), and a long one takes
several minutes. The queue at the top of the app shows progress and has
**Stop**.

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

## Set loop points

Loop points mark the part of a sound that repeats: in the player bar with
**Repeat this sound** on, in a studio clip longer than the sound, and in game
engines that read them from the WAV file.

1. On the sound's full page or in its details panel, drag across the waveform to
   select the part to repeat.
2. In the **Selection** group, click **Set loop**. A line under the waveform
   shows the loop, and **Loop** in the details gives its times.
3. To remove it, in the **Whole clip** group, click **Clear loop**.

Loop points do not change the audio. Setting them by hand does not smooth the
join either; to get a seamless one, [generate a
loop](./GENERATING-SFX.md#make-a-seamless-loop). Edited versions start without
loop points.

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

The stems appear on the track's full page, under **Stems**.

## Mix the stems

1. On the track's full page, under **Stems**, click the play button. All the
   stems play together.
2. Set the balance while it plays. Each stem has a volume slider, **M** (mute)
   and **S** (solo). While any stem is soloed, only soloed stems are heard.
   Double-click a slider to put it back to 0 dB.
3. Click **Save this mix**. The mix is a new sound, listed under **Versions**
   on the track's page.

A saved mix keeps the level you set. If it would clip, the whole mix is turned
down by the same amount.

To keep the stems themselves, click **Download stems** for a zip with one WAV
per stem. Volume, mute and solo do not change these files.

To carry on in the studio, click **Open stems in Studio**. Each stem gets its
own track, with the volume, mute and solo you set.

If you split a track more than once, **Stems** shows the latest split that
covers the whole track: one that kept every stem, or merged the rest into one.
Other stems are listed under **Versions**, including those from a later split
that threw some away. Stems split before Mirli kept
their original levels were each evened to the same loudness, so quiet parts
play too loud. Split the track again to fix that.

Long tracks are heavy. Playing loads every stem into memory, about 110 MB per
stem for each 5 minutes of stereo. **Save this mix** can take a minute or more
for a track of a few minutes, and Mirli answers nothing else until it is done.

## What's next

- Put your edits or stems on a timeline in the [studio](./STUDIO.md).
- [Find and manage your sounds](./LIBRARY.md) in the library.
- [Make music and write lyrics](./GENERATING-MUSIC.md) with stems split as it renders.
