# Export for a game engine, the web or mobile

An export preset sets the file format, sample rate, bit depth, channels, peak ceiling and file names in one choice.
The sounds in your library stay as they are.

## Export sounds

1. In the library, narrow the list to the sounds you want, and then click **Export**. Or click **Select**, tick some, and
   export those. For one sound, select
   **Export…** in its row's **⋯** menu. The same menu is on the card that appears when you export a story from the
   studio.
2. Pick a preset.
3. Optional: change any setting. The preset then reads *edited*, and the export uses what you see.
4. Optional: untick the sounds you don't want.
5. Click **Export**.
6. Click **Open folder**, or **Download ZIP** if Mirli runs on another machine.

Each export writes one new folder in `exports/sounds/` in the [data directory](./INSTALL-CONFIG.md), named after the
time and the preset. Mirli never deletes these folders; remove the ones you are done with.

One export takes up to 500 sounds, from the library, over HTTP and over MCP. On a longer list the library's button says
**Export first 500**.

## Save your own preset

1. In the export dialog, change the settings.
2. Click **Save as preset**, enter a name, and then click **Save**.

To change a preset of yours, pick it, change its settings and click **Update preset**. Built-in presets can't be
changed.

## Built-in presets

| Preset | File | Channels | Name style |
|---|---|---|---|
| Godot | WAV, 44.1 kHz, 16-bit | Mono | `snake_case` |
| Godot music | OGG Vorbis, 44.1 kHz | Original | `snake_case` |
| Unity | WAV, 48 kHz, 16-bit | Original | `PascalCase` |
| Unreal | WAV, 48 kHz, 16-bit | Original | `PascalCase` |
| Web | MP3, 44.1 kHz | Original | `kebab-case` |
| Mobile | MP3, 44.1 kHz | Original | `snake_case` |

What each one follows:

- **Godot** imports WAV, Ogg Vorbis and MP3. Its manual says to use WAV for short effects and Ogg Vorbis for music,
  speech and long effects, that most effects can be mono, and that 24-bit and rates above 48 kHz have no audible
  benefit ([Importing audio samples](https://docs.godotengine.org/en/stable/tutorials/assets_pipeline/importing_audio_samples.html)).
  44.1 kHz is the engine's default mix rate
  ([ProjectSettings](https://docs.godotengine.org/en/stable/classes/class_projectsettings.html)), and `snake_case` is
  its file naming rule
  ([Project organization](https://docs.godotengine.org/en/stable/tutorials/best_practices/project_organization.html)).
- **Unity** imports WAV, MP3, OGG, AIFF and FLAC, but not Opus
  ([Audio file compatibility](https://docs.unity.com/en-us/engine/current/manual/audio/files/compatibility)).
- **Unreal** imports 16- or 24-bit files at any rate and converts them to 16-bit without dither, so it recommends
  16-bit files ([Importing audio files](https://dev.epicgames.com/documentation/en-us/unreal-engine/importing-audio-files)).
  Mirli dithers when it writes 16-bit.
- **Web**: MP3 plays in every major browser, while Safari doesn't play Vorbis
  ([Web audio codec guide](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Audio_codecs)).
- **Mobile**: [Android](https://developer.android.com/media/platform/supported-formats) and
  [iOS](https://developer.apple.com/library/archive/documentation/AudioVideo/Conceptual/MultimediaPG/UsingAudio/UsingAudio.html)
  both decode MP3.

The rest is Mirli's choice, not the target's rule: 48 kHz and 16-bit for Unity, 48 kHz for Unreal, 44.1 kHz for Web and
Mobile, the name styles other than Godot's, and the −1 dBTP peak ceiling.

## Settings

| Setting | Values |
|---|---|
| Format | WAV, OGG Vorbis, Opus or MP3. All but WAV need `ffmpeg` on the server's `PATH`; without it the export is refused and says so |
| Sample rate | 22.05, 44.1 or 48 kHz. Opus is always 48 kHz |
| Bit depth | 16 or 24. WAV only |
| Channels | Original, mono or stereo |
| Peak ceiling | In dBTP, −24 to 0, or empty for none. Louder sounds are turned down to it before encoding; quieter ones are left alone. Encoding to OGG, Opus or MP3 can raise peaks again, so those files can exceed the ceiling |
| Name style | As named, `snake_case`, `kebab-case` or `PascalCase` |
| File name | `{name}`, `{index}` (01, 02…) and `{id}`, with any text around them, such as `sfx_{name}` |

Two sounds that would get the same file name get a number: `door.wav`, `door_2.wav`.

## The manifest

Every export folder has a `manifest.json` for an import script to read:

```json
{
  "version": 1,
  "created_at": "2026-12-22T16:15:30.000Z",
  "preset": {
    "name": "Godot",
    "format": "wav",
    "sample_rate": 44100,
    "bit_depth": 16,
    "channels": "mono",
    "peak_db": -1,
    "naming": "{name}",
    "name_case": "snake"
  },
  "sounds": [
    {
      "file": "vault_door_slam.wav",
      "id": "<SOUND_ID>",
      "name": "Vault door slam",
      "tags": ["door"],
      "duration_s": 1.5,
      "frames": 66150,
      "sample_rate": 44100,
      "bit_depth": 16,
      "channels": 1,
      "size_bytes": 132344
    }
  ]
}
```

A [variation set](./VARIATION-SETS.md#export-a-set) adds `set`, with its name, `mode`, `pitch_semitones`, `volume_db`,
`engine` and `notes`, and `helpers`, the engine files in the folder.

`duration_s` and `frames` are the length of the audio written, before any padding a lossy codec adds. `bit_depth` is
`null` for the lossy formats. Loop points are not exported, in the manifest or the files. To keep them, download the sound's WAV from the library.

## What's next

- [Export a variation set](./VARIATION-SETS.md#export-a-set) with a random-playback file for Godot, Unity or Unreal.
- [Sound export endpoints](./API-SOUNDS.md#export-sounds) to export over HTTP.
- [`mirli.export_sounds`](./MCP-SOUNDS.md#soundboxexport_sounds) to have an agent do it.
