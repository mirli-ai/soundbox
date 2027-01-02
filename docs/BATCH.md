# Change many sounds at once

A batch does the same work on up to 500 sounds in one job: repair, trim, loudness, conversion, or a split into stems. It
takes sounds from your library or the audio files in a folder. Your originals are never changed.

## Run a batch

1. To use sounds from your library, click **Select**, tick them, and then click **Batch**. To use a folder, click
   **Batch** without selecting anything, and then enter the folder or click **Browse…**.
2. Turn on what you want done:

   | Option | What it does |
   |---|---|
   | **Repair clicks and clipping** | [Repairs](./LIBRARY-CLEAN-UP.md#repair-clipping-and-clicks) clicks and flattened peaks |
   | **Trim silence** | Cuts the start and end where the sound is under −50 dB, and keeps 10 ms on each side |
   | **Loudness** | Brings each sound to the level you set, in LUFS |
   | **Split into stems** | Separates a mix with an [installed model](./LIBRARY-EDITING.md#split-a-track-into-stems). Runs on its own, without the other three |

3. In **Save to**, pick **Library** for new sounds beside the originals, or **Files** to write a new folder in an
   [export preset's](./EXPORT-PRESETS.md) format. With **Files** you can leave every option off, to convert only.
4. Click **Start**.

Each sound gets a row that says what was done, or why it failed. One that fails does not stop the rest. Saving to the
library skips a sound that needs no change. You can leave the page while the batch runs: open it again from the queue at
the top of the window.

**Stop** ends the batch, and so does quitting Mirli. What was finished stays. A split can take a
moment to stop.

## Limits

- **Loudness** never pushes peaks over full level, so a sound with sharp peaks can end up quieter than you asked. The
  row shows the loudness it got, as the file has it: after the preset's channels and peak ceiling. MP3, OGG and Opus can
  come out slightly different. A sound under half a second is too short to measure and has its peak set to −1 dB.
- A long sound takes a lot of memory: five minutes of stereo needs about 850 MB while it is worked on.
- A folder's own folders are not read, and files can be up to 1 GB. MP3, OGG, Opus, FLAC, M4A, AAC and
  AIFF files need `ffmpeg` on the server's `PATH`, and so do
  compressed WAV files, such as ADPCM.
- A folder is on the machine Mirli runs on. A server with its `filesystem` capability off doesn't offer one.
- A batch waits its turn in the queue with everything else Mirli renders.

## What's next

- [Batch endpoint](./API-SOUNDS.md#batch), to start one from a script.
- [`mirli.batch_sounds`](./MCP-SOUNDS.md#mirlibatch_sounds), to have an agent do it.
