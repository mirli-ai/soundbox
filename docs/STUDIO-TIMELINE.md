# Arrange clips on the timeline

When the timeline is narrow, tools without room on its toolbar are under **More tools**.

![The Timeline panel with five lanes of clips and two dialogue clips selected](../site/public/docs/studio/timeline.webp)

## Select clips

1. To select one clip, click it.
2. To add a clip to the selection or take it out, hold <kbd>Shift</kbd> and click it.
3. To select a group, drag across an empty part of a lane. Every clip the box touches is selected.

## Move clips

1. Select the clips you want to move.
2. Drag any one of them to a new time, a new lane, or both. A selection moves together and keeps its spacing.

To place a clip without snapping, hold <kbd>Alt</kbd> (<kbd>Option</kbd> on macOS) while you drag.

## Trim a clip

1. Point to the start or end edge of the clip until the pointer changes.
2. Drag the edge inward to hide part of the sound, or outward to bring it back.

A clip whose sound has [loop points](./LIBRARY-EDITING.md#set-loop-points) can be dragged longer than the sound. It
repeats the loop to fill its length, in playback and in the export.

## Split a clip

1. Click the ruler to put the playhead where you want the cut.
2. Click the clip to select it.
3. On the timeline toolbar, click **Split the selected clip at the playhead** (the scissors). The clip becomes two
   clips.

To cut every clip the playhead crosses, right-click an empty part of any lane and select **Split all at playhead**.

## Fade a clip in or out

1. Find the clip's small square fade handles: one just inside its start for a fade in, one just inside its end for
   a fade out.
2. Drag the handle toward the middle of the clip. The fade is drawn over the waveform.

Clips that overlap on the same lane crossfade across the overlap. To layer two sounds at full level, put them on
different lanes.

![Close-up of a clip's start, with the trim strip along its edge and the small square fade handle outlined](../site/public/docs/studio/fade-trim.webp)

## Copy and paste a clip

1. Click the clip.
2. Press <kbd>Ctrl</kbd>+<kbd>C</kbd> (<kbd>Command</kbd>+<kbd>C</kbd> on macOS).
3. Right-click an empty part of a lane where you want the copy.
4. Select **Paste here**.

To place a copy straight after the original instead, click **Duplicate the selected clip** on the toolbar.

## Mute or delete a clip

1. Click the clip.
2. On the timeline toolbar, click **Mute the selected clip** or **Delete the selected clip**.

Deleting a clip takes it off the timeline only; its sound stays in your library.

## Loop part of the story

1. Hold <kbd>Shift</kbd> and drag along the ruler to mark the region.
2. On the timeline toolbar, click **Loop the marked region**. Playback repeats the region.

![A region marked on the ruler with a Shift-drag, shaded across the lanes, over two dialogue clips](../site/public/docs/studio/ruler-region.webp)

## Mark a moment

1. Click the ruler to put the playhead on the moment.
2. On the timeline toolbar, click the flag, or press <kbd>Shift</kbd>+<kbd>M</kbd>.
3. Enter a name and press <kbd>Enter</kbd>, or press <kbd>Escape</kbd> to keep the one it has.

Clips snap to markers as you drag them. See [Score a video](./STUDIO-VIDEO.md#mark-a-moment).

## Zoom in and out

1. On the timeline toolbar, click **Zoom in** or **Zoom out**.

## What's next

- [Regenerate, extend or repaint a clip](./STUDIO-CLIP-MENU.md) to change the audio inside a clip.
- [Mix the tracks](./STUDIO-MIXING.md) to set the level of each lane.
- [Keyboard shortcuts](./STUDIO-SHORTCUTS.md) to do all of this from the keyboard.
