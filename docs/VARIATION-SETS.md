# Vary a sound for a game

A variation set is a group of variations of one sound, such as six footsteps, that a game plays at random so that it never
sounds the same twice. Mirli makes the variations, groups them, and exports them with a file that sets up random playback in
Godot, Unity or Unreal.

## Make variations

1. In the library, open a sound's **⋯** menu and select **Make variations…**.
2. Set how many, and how far each may move in pitch, volume and tone.
3. Click **Make 4 variations**.

The variations are new sounds in your library, and a new set opens with them and the original. No model is used, so it
takes a moment. It works on sounds up to 60 seconds long.

- **Pitch** changes the length too: higher is shorter.
- **Volume** never goes above full level, so a loud sound mostly gets quieter.
- **Tone** makes the sound brighter or darker above 3 kHz.

## Group your own sounds

1. In the library, click **Select** and tick the sounds.
2. Click **Add to set**.
3. Name a new set, or pick one you have.
4. Click **Add**.

**Add to set…** in a sound's **⋯** menu does the same for one sound. A sound can be in several sets.

## Listen and adjust

Open **Library > Sets** and pick a set. **Play next** plays one sound the way a game would.

![A set of six boot steps on gravel, with its order, random pitch and random volume above the list](../site/public/product/app-variation-set.webp)

| Setting | What it does |
|---|---|
| Order | **Random, no repeats** never plays one sound twice in a row. **Random** may. **In order** goes through the list |
| Random pitch | Shifts each play up or down by up to this much |
| Random volume | Spreads the plays over plus or minus this much. In Mirli and Unity the loudest is the file's own level, so nothing clips |

Deleting a set leaves its sounds in the library.

## Export a set

1. Open the set and click **Export**.
2. Pick a [preset](./EXPORT-PRESETS.md). **Random playback file** follows it, and you can change it or pick **None**.
3. Click **Export**.

The folder has the sounds, `manifest.json` and one file for the engine.

### Godot

Copy the folder into your project. Once Godot has imported the sounds, set the `.tres` file as the `stream` of an
`AudioStreamPlayer` and call `play()`. It is an
[`AudioStreamRandomizer`](https://docs.godotengine.org/en/stable/classes/class_audiostreamrandomizer.html) and carries
the order, pitch and volume. Godot moves the volume up as well as down, so with random volume set **Volume dB** on the
player to minus that amount, or a loud sound can clip. Keep the file beside the sounds: it finds them
[by relative path](https://docs.godotengine.org/en/stable/engine_details/file_formats/tscn.html).

### Unity

1. Copy the folder into `Assets`.
2. Add the script, such as `Footstep_3f2a1bPlayer`, to a GameObject. Part of the set's id is in the name, so two sets called
   "Footstep" can be in one project.
3. Drag the clips into **Clips**.
4. Call `Play()` on it from your code.

Order, pitch and volume start as you set them in Mirli. The script only turns clips down, over the same range, because
a volume above 1 [can clip](https://docs.unity.com/en-us/engine/current/script-reference/unityengine/audiosource/playoneshot).
Pitch is set on the Audio Source, so it can also move a sound that is still playing.

To use Unity's own
[Audio Random Container](https://docs.unity.com/en-us/engine/6000.0/manual/audio/random-container/ui) instead, pick
**None** for the playback file and build the container from the clips in Unity. Unity has no public way to make one from
outside.

### Unreal

1. Turn on the
   [Python Editor Script Plugin](https://dev.epicgames.com/documentation/en-us/unreal-engine/scripting-the-unreal-editor-using-python).
2. Select **File > Execute Python Script** and pick the `import_` file.

It imports the sounds to a folder of the set's own in `/Game/Audio/` and makes a Sound Cue with a
[Random node](https://dev.epicgames.com/documentation/en-us/unreal-engine/sound-cue-reference-for-unreal-engine). **Random,
no repeats** plays every sound before one comes round again.

The cue has three limits:

- Random pitch and volume are not in it. Add a Modulator node to the cue.
- It can't play in order.
- It takes up to 32 sounds.

If the cue already exists, the script leaves it as it is and only updates the sounds.

### What was tested

With WAV files, the Godot file loads in Godot 4.3 and the Unreal script runs in Unreal Engine 5.8. The Unity script
compiles for Unity 6000.3, and has not been run in a game yet.

## What's next

- [Variation set endpoints](./API-SOUNDS.md#variation-sets) over HTTP.
- [`mirli.make_variants`](./MCP-SOUNDS.md#mirlimake_variants) to have an agent do it.
