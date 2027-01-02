# Describe a voice

Make a new voice from a few words, with no recording of anyone.

## Before you begin

- On the **Models** page, download a model that designs voices, such as VoxCPM2.

## Describe it and pick a take

1. In the **Voice Lab**, click **New voice**.
2. On the **Voice creation** page, under **Describe**, click **Create**.
3. In **Description**, write what the voice sounds like: age, gender, pitch, pace
   and tone. For example, *An old man, low and gravelly, unhurried*.
4. Click **Generate 3 takes**. Each take is a different voice that fits.
5. Play the takes and select one. For more, click **Generate 3 takes** again.
6. In **Name**, enter a name, and then click **Save voice**.

![The Describe page with a description, a sample line, three takes with the second selected, and the name The Keeper](../site/public/product/app-voice-design.webp)

The take becomes the voice's clip, and the description its notes. Takes you
don't save are deleted when you leave the page.

## Models that take a description

| Model | Languages | The saved voice speaks with |
| --- | --- | --- |
| [VoxCPM2](https://huggingface.co/openbmb/VoxCPM2) | 30, including English | VoxCPM2 |
| [Qwen3 TTS 1.7B VoiceDesign](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign) | 10, including English | A cloning model, such as Qwen3 TTS 1.7B Base |
| [Irodori TTS 600M v3 VoiceDesign](https://huggingface.co/Aratako/Irodori-TTS-600M-v3-VoiceDesign) and v4 Small | Japanese | The same model |

Write the **Sample line** in a language the model speaks. Only VoxCPM2 has been
tested in Mirli.

## What's next

- [Compare your voices](./VOICE-LAB.md#compare-voices) on the same line.
- [Control how a line is read](./VOICE-LAB-DELIVERY.md) in a studio script.
- [Create a voice from a description](./API-VOICES.md#design-a-voice) over HTTP.
