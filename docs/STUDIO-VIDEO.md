# Score a video

Put a video behind a story, place sounds against the picture, and export the video with its new sound.

![A platformer video above three tracks of jump, coin and crate sounds, with markers named First coin, Crate, Door opens and Flag, and the picture beside them](../site/public/product/app-studio-video.webp)

## Before you begin

- Have an MP4, MOV, WebM or MKV file of up to 15 minutes and 2 GB.
- Open a story in the studio, in either builder.

## Add a video

1. Drag the video file onto the timeline. On an empty timeline, you can also click **Add a video**.

The frames appear in a strip above the lanes, and the **Video** panel opens. The video's own sound goes onto its own
track, *Original sound*, at the start of the story. Mute the track, turn it down or delete the clip like any other.

You can also add a video from the panel: in the **Panels** menu, select **Video**, and then choose a file.

The file is copied into Mirli's data folder, so you can move or delete the original. A story has one video at a time.
An MP4 that holds only sound is imported as a sound.

## Find a moment

1. Drag along the ruler. The picture follows the playhead.
2. To play from there, press <kbd>Space</kbd>. Clicking the picture also plays and stops.

To watch the picture on a second screen, click the pop-out icon in the **Video** panel's header. It stays in step with
the timeline.

## Mark a moment

1. Put the playhead on the moment.
2. Press <kbd>Shift</kbd>+<kbd>M</kbd>, or click the flag on the timeline toolbar.
3. Enter a name and press <kbd>Enter</kbd>. To rename it later, double-click it.

Clips, and the edges you trim, snap to markers. To move a marker, drag it. To place it without snapping, hold
<kbd>Alt</kbd> (<kbd>Option</kbd> on macOS) while you drag. To delete it, point to it and click the bin.

## Mark the cuts

1. In the **Video** panel's header, click the scissors, **Find cuts**. Reading the frames takes a few seconds for each
   minute of video.
2. Move **Sensitivity** until the pictures show the cuts you want. Higher finds more.
3. To leave a cut out, click its picture.
4. Click **Add *n* markers**.

Each marker sits on the first frame of the new shot. Flashes and camera moves don't count as cuts. Dissolves and fades
are not found, and cuts between very dark shots can be missed, so mark those yourself.

## Find a tempo for the markers

1. On the **Markers** row, click the gauge, **Find a tempo**.
2. Under **Music starts at**, select the beginning or a marker.
3. To have markers fall on the first beat of a bar, select **Bars of 4**.
4. Select a tempo. The list starts with the one that fits best for the gap between its beats, and the **Markers** row shows its beats.
5. Click **Use *n* BPM in the prompt** to write music at that tempo. The playhead moves to where the music starts, and the new
   clip goes there.

The distances are in frames of your video. A music model follows a tempo closely but not exactly, so check the result
against the picture and trim it if needed.

## Export the video

1. In the studio header, click **Export**.
2. Under **Format**, select **Video**.
3. Optional: under **Master**, select a character and a loudness level.
4. Click **Export**. When the file is ready, the studio shows its name and folder. Click **Show file** to open the
   folder. If Mirli runs on another computer, your browser downloads the file instead.

Exported videos stay in `exports/videos` in Mirli's data folder and take up space there until you delete them.

The picture is copied without re-encoding, so it looks the same as the original and the export is quick. The new file
has the length of the video: sound past its end is left out. WebM videos are saved as MP4.

To export one stretch, hold <kbd>Shift</kbd> and drag along the ruler, and then select **Marked region** under
**Format**. The browser re-encodes that stretch of the picture, so keep the page open until it finishes.

To save only the sound, select **Audio**. To finish in another editor, select **Stems**. See
[Export the mix](./STUDIO-EXPORT.md).

## Replace or remove the video

1. In the **Video** panel's header, click **Replace** or **Remove**.

The clips of the video's original sound go with it. Your other clips and the markers stay where they are. A
replacement's sound goes on the same track, with that track's name, volume, mute and devices. If you had deleted the old
original sound, the new one comes in muted. **Undo** puts the video and its sound back.

## If it doesn't work

| What you see | What to do |
| --- | --- |
| The video is refused | Save it as an MP4 with H.264 video, no longer than 15 minutes |
| The picture stays black, but the file was accepted | The browser can't show that format. The export still works. Save the video as H.264 to see it |
| *This browser can't read the video's sound* | Open the story in another browser. The sound is added there. Until then the export dialog says *Without the original sound* |
| **Find cuts** can't read the video | Try another browser, or save the video as H.264 |
| **Marked region** fails | Export the whole video, or try another browser |

## What's next

- [Fit a sound effect to a moment](./STUDIO-ADDING.md#fit-a-sound-effect-to-a-moment) to put a sound on what you see.
- [Arrange clips on the timeline](./STUDIO-TIMELINE.md) to place, trim and fade sounds.
- [Fit music to a scene](./STUDIO-ADDING.md#fit-music-to-a-scene) to write music that ends where the scene does.
- [Mix the tracks](./STUDIO-MIXING.md) to balance the new sound with the original.
