# Add sound to the timeline

## Before you begin

- Open a story in the studio. To start one, see [Turn a script into a scene](./STUDIO-SCRIPT.md) or, for music and
  sound effects, click **Studio**, then **New**, then **Music & SFX**.

## Generate a sound or music into the story

1. In the **Panels** menu, select **Prompt**.
2. In the **Prompt** panel, select **Music** or **SFX**, and then a model.
3. Describe the sound or music you want. For how to write a prompt each model understands, see
   [Generating](./GENERATING.md).
4. Optional: to choose the lane, click a clip on that lane first. The sound goes onto that lane if the stretch it
   needs is free, and onto a new track if not.
5. Click **Generate & insert**. A placeholder clip shows while it renders. The finished sound lands on the timeline
   and in your library, and the attempt is listed in the **History** panel.

![The Prompt panel with the Model list, the Styles box and the Generate & insert button](../site/public/docs/studio/prompt.webp)

The sound starts at the start of the selected clip, or at the playhead when nothing is selected or the story is
playing.

## Fit a sound effect to a moment

1. Hold <kbd>Shift</kbd> and drag along the ruler to mark the moment.
2. In the **Prompt** panel, open **SFX** and describe the sound.
3. Turn on **Fit to marked region**.
4. Click **Generate & insert**.

The sound starts where the region starts and is exactly as long. If the model makes a shorter one, silence follows it.
With more than one variation, the first goes on the timeline and the rest are in your library.

A region can be from half a second to the longest sound the model makes.

## Add a sound from your library

1. Put the playhead where the sound should start.
2. On the timeline toolbar, click **+**. On an empty timeline, you can also click **Add a sound**.
3. Search for the sound, and then click it. From the keyboard, use the arrow keys and <kbd>Enter</kbd>.

The sound goes on the selected clip's track if that stretch is free, and onto a new track if not. Below the list,
**Import** adds a file from your computer, **Generate** opens the **Prompt** panel, and **Voice line** writes a line.

## Fit music to a scene

1. Hold <kbd>Shift</kbd> and drag along the ruler to mark the scene.
2. In the **Prompt** panel, select **Music**, choose a model and describe the music.
3. Turn on **Fit to marked region**.
4. Click **Generate & insert**.

The music starts where the region starts, and its ending lands on the region's end. To keep the first beat on the
start, name a tempo in the prompt, such as *100 BPM*. At a slow tempo the ending comes first.
Up to 7 seconds come off the front of the music, so a quiet intro can be lost.

A region can be as long as the longest music the model makes at once: 60 seconds with ACE-Step. Close to that, the music
can end in a few seconds of silence.

## Drag in a sound from your library

1. In the **Panels** menu, select **Library**.
2. Drag a sound from the **Library** panel onto a lane. It starts where you let go. If that stretch of the lane is
   taken, it goes onto a new track instead.

## Import a file from your computer

1. Right-click an empty part of a lane, at the time you want the file to start.
2. Select **Import from computer…**.
3. Choose the audio file. It is added to your library and placed exactly where you clicked.

You can also drag an audio file from your desktop straight onto a lane. To add a video, see
[Score a video](./STUDIO-VIDEO.md).

![The menu for an empty part of a lane, headed 26s · track 1, with Create voice line, New recording, New prompt, Insert sample, Import from computer, Split all at playhead, Paste here and Add track](../site/public/docs/studio/lane-menu.webp)

## Record from your microphone

1. Click the ruler to put the playhead where the take should start.
2. On the timeline toolbar, click **Record onto a new track at the playhead** (the circle).
3. If your browser or the desktop app asks, allow the microphone.
4. Check that the level meter that appears with the timer moves while you speak.
5. To stop, click **Stop recording**. The take goes onto a new track starting at the playhead, and into your library
   as *Take* followed by the time.

![The timeline toolbar while recording: the record button lit, the elapsed time at 3.0s and the level meter](../site/public/docs/studio/recording.webp)

If recording cannot start, point to the record button: its tooltip says why.

## Add a spoken line at a particular spot

1. Right-click an empty part of a lane at the time you want the line.
2. Select **Create voice line**.
3. In the box, enter what the line says and press <kbd>Enter</kbd>. A written line appears on the lane.
4. Right-click the new clip and select **Read this line**. The line is read in the story's default voice.

## What's next

- [Arrange clips on the timeline](./STUDIO-TIMELINE.md) to move, trim and fade what you added.
- [Mix the tracks](./STUDIO-MIXING.md) to balance the lanes.
- [Record a MIDI take](./STUDIO-MIDI.md) to play a melody in.
