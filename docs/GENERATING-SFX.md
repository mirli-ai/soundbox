# Make sound effects

## Before you begin

- Download a sound-effects model on the **Models** page.

## Make a sound effect

1. In the sidebar, click **Create**, and then click the **SFX** tab.
2. Optional: to use a different model, click the model name in the prompt box
   and select one. The menu shows each model's licence.
3. In the prompt box, enter a description of the sound: what it is made of, what
   happens to it, and where the listener is. For example, "heavy wooden door
   slamming shut in a cold stone corridor". See
   [Write prompts that work](./GENERATING-PROMPTS.md#describe-a-sound-effect).
4. Optional: to get several variations at once, click **Variations** and select a
   number from 1 to 4.
5. Click **Generate**. The sounds appear first in the SFX list while they render.
6. To hear one, click its row. It plays in the player bar.

## Change the settings

Click a settings box to change it. A box appears only when the selected model
uses that setting.

| Box | What it changes |
| --- | --- |
| **Duration** | How long the sound should be, in seconds. |
| **Variations** | How many to make at once, from 1 to 4. |
| **Loop** | Makes the sound repeat with no audible seam. Needs a **Duration** of at least 2 seconds. |
| **Seed** | The random starting point. **Random** by default. |
| **Steps** | How many passes the model makes. More is slower and usually cleaner, up to a point. |
| **Guidance** | The CFG scale: how closely the model follows your words. Too high sounds harsh; too low wanders off. |
| **Negative prompt** | What to steer away from, such as "music, voice, reverb". |
| **Project** | The [project](./LIBRARY.md#file-sounds-into-projects) the new sounds are filed into. |
| **Tags** | Labels such as "impact, wood, ui", to filter by in the library later. |

Each model starts with **Steps** and **Guidance** values that suit it. Change
them only after the prompt is right.

## Make a seamless loop

Loops suit sounds that carry on, such as rain, wind, room tone or a machine hum.

1. In the **Create** panel, click **Duration** and set at least 2 seconds.
2. Click **Loop**. The box reads **Seamless loop**.
3. Click **Generate**.
4. To hear it go round, click the sound's row, and then click **Repeat this
   sound** in the player bar.

The loop can come out a little shorter or longer than the duration you set,
because Mirli picks the point where the end best meets the start. A sound that
does not loop cleanly is flagged by the quality check.

The WAV file carries its loop points, so game engines and samplers that read
them loop it on import. In Godot 4, leave the import's **Loop Mode** on **Detect
From WAV**. To move or clear the points, see
[Set loop points](./LIBRARY-EDITING.md#set-loop-points).

## Refine a sound with a locked seed

The same prompt, model and seed give you the same sound again. To change one
thing at a time, lock the seed of a sound you like:

1. In the library, open the sound's details and note its **Seed**.
2. In the **Create** panel, click **Seed**.
3. Click the lock icon, and then enter the seed.
4. Change one word of the prompt, and then click **Generate**.

![The Seed box open in the Create panel, with the seed locked to 4182](../site/public/docs/making/docs-making-sfx-seed.webp)

## Keep the best one

- To find a sound again, in its row's **⋯** menu, select **Add to favourites**,
  and then filter the library by **Favourites**.
- To make a variation of an earlier sound, open its full page, click **⋯**, and
  select **Reuse prompt**. Its prompt, model and settings go back into the
  **Create** panel.

To rename or delete sounds, see [Find and manage your sounds](./LIBRARY.md).

## Fix common problems

**The sound is silent, or nearly.** Describe the physical sound instead of an
abstract word; see
[Fix a prompt that does not work](./GENERATING-PROMPTS.md#fix-a-prompt-that-does-not-work).

**The sound is shorter than the duration you set.** Mirli trims silence at the
edges. To keep it, turn off **Trim silence** in **Settings > Sound & files**.

**Generation is much slower than you expect.** Go to **Settings > Performance**.
The line under **Compute device** says whether a GPU was detected and what
generation is running on. "Running on cpu" means your graphics card is not being
used.

## What's next

- [Find and manage your sounds](./LIBRARY.md) in the library.
- [Edit a sound](./LIBRARY-EDITING.md): trim it, reverse it or change its pitch.
- Place sound effects on a timeline in the [studio](./STUDIO.md).
