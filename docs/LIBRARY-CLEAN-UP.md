# Clean up and repair a sound

Each of these saves a new sound. The original is not changed.

## Clean up speech

Do this before you make a voice from a noisy recording.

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

## Repair clipping and clicks

Clipping is the crackle of a sound too loud for its file, with its peaks cut flat.

1. In the library, find a sound labelled **Clipped** or **Clicks**.
2. Click **Repair** next to the label. When it is done, click **Open** in the message.

To repair a sound that has no label, or many at once, use **Repair clicks and clipping** in a
[batch](./BATCH.md).

Repair redraws the peaks that were cut off and fills in clicks of up to half a millisecond. The rest of the sound stays
the same, apart from its level when the new peaks need room.

## What's next

- [Clone a voice](./VOICE-LAB-CLONE.md) from the clean recording.
- [Edit a sound](./LIBRARY-EDITING.md): trim, volume, EQ, pitch and speed.
- [Change many sounds at once](./BATCH.md).
