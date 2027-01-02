# Use the Voice Lab

To open the Voice Lab, click **Voice Lab** in the sidebar.

![The Voice Lab page with five voices as cards and the details panel for Mara open, showing Try it and her recent reads](../site/public/docs/making/docs-making-voice-lab.webp)

## Try a voice

1. On the **Voice Lab** page, click a voice's card. Its details panel opens.
2. Under **Try it**, enter a line.
3. Click **Read it**. The take plays and is added to **Recent reads**.

## Find a voice by its attributes

A voice can have a gender, age, accent, language and use case, plus tags of your
own.

- To filter, select a value in the **Gender**, **Age**, **Accent**, **Language**
  or **Use case** pill on the **Voice Lab** page. The number beside each value is
  how many voices it leaves. The same pills are in every voice picker.
- To search, type a tag or an attribute in **Search voices**.
- To set them, open a voice and edit **Attributes** in its details panel.

Built-in and starter voices arrive with what their model documents. The rest is
left as **Not set**. A voice file you export carries tags and attributes with it.

## Compare voices

1. On the **Voice Lab** page, in the **Compare voices** panel, select two to four
   voices.
2. Enter the line.
3. Click **Read it in 2 voices**. The takes appear side by side.

## Make a new voice

To make a voice, click **New voice**, and then choose a way on the
**Voice creation** page:

| Way | What you need | Guide |
| --- | --- | --- |
| **Clone** | One to five recordings of one person | [Clone a voice](./VOICE-LAB-CLONE.md) |
| **Describe** | A few words | [Describe a voice](#describe-a-voice) |
| **Built-in** | Nothing | [Save a built-in voice](#save-a-built-in-voice) |

## Describe a voice

You need a model that designs voices, such as VoxCPM2.

1. On the **Voice creation** page, under **Describe**, click **Create**.
2. In **Description**, write what the voice sounds like: age, gender, pitch, pace
   and tone. For example, *An old man, low and gravelly, unhurried*.
3. Click **Generate 3 takes**. Each take is a different voice that fits.
4. Play the takes and select one. For more, click **Generate 3 takes** again.
5. In **Name**, enter a name, and then click **Save voice**.

![The Describe page with a description, a sample line, three takes with the second selected, and the name The Keeper](../site/public/product/app-voice-design.webp)

The take becomes the voice's clip, and the description its notes. Takes you
don't save are deleted when you leave the page.

These models take a description:

| Model | Languages | The saved voice speaks with |
| --- | --- | --- |
| [VoxCPM2](https://huggingface.co/openbmb/VoxCPM2) | 30, including English | VoxCPM2 |
| [Qwen3 TTS 1.7B VoiceDesign](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign) | 10, including English | A cloning model, such as Qwen3 TTS 1.7B Base |
| [Irodori TTS 600M v3 VoiceDesign](https://huggingface.co/Aratako/Irodori-TTS-600M-v3-VoiceDesign) and v4 Small | Japanese | The same model |

Write the **Sample line** in a language the model speaks. Only VoxCPM2 has been
tested in Mirli.

## Save a built-in voice

1. On the **Voice creation** page, under **Built-in**, click **Create**.
2. In the **Voice** list, select a voice.
3. Click **Save voice**. The voice is saved under the model's own name for it.

## Convert a voice

With a voice conversion model installed, the **Voice Lab** page has a
**Convert a voice** panel. It keeps the performance of a sound from your library
and changes the speaker to one of your cloned voices.

1. In **Model**, select the conversion model.
2. In **Source sound**, select the sound to convert.
3. In **Target voice**, select one of your cloned voices.
4. Click **Convert**.

## What's next

- [Clone a voice](./VOICE-LAB-CLONE.md), after you
  [record a good sample](./VOICE-LAB-SAMPLE.md).
- [Control how a line is read](./VOICE-LAB-DELIVERY.md) in a studio script.
- Read what you may and may not clone in
  [About consent and permitted use](./VOICE-LAB-CONSENT.md).
